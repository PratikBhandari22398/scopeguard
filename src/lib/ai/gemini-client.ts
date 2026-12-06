import { GoogleGenAI } from '@google/genai';
import { assertServerRuntime } from '@/lib/security/env';
import { classifyGeminiSdkError, GeminiProviderError } from './errors/gemini-error';
import type { TokenUsageMetadata } from './types';

export interface GeminiRuntimeConfig {
  apiKey: string;
  model: string;
}

export interface GeminiInteractionClient {
  interactions: {
    create(
      params: {
        model: string;
        input: string;
        system_instruction?: string;
        generation_config?: {
          temperature?: number;
          max_output_tokens?: number;
        };
        response_format?: {
          type?: 'text';
          mime_type?: string;
          schema?: Record<string, unknown>;
        };
        store?: boolean;
      },
      options?: {
        timeout_ms?: number;
        maxRetries?: number;
        signal?: AbortSignal;
      },
    ): Promise<{
      id?: string;
      status?: string;
      output_text?: string;
      steps?: Array<{
        type?: string;
        content?: unknown;
      }>;
      usage?: {
        total_input_tokens?: number;
        total_output_tokens?: number;
        total_tokens?: number;
      };
    }>;
  };
}

export interface GeminiClientOptions {
  clientFactory?: (apiKey: string) => GeminiInteractionClient;
  timeoutMs?: number;
  maxRetries?: number;
  baseBackoffMs?: number;
  maxRequestChars?: number;
  maxResponseBytes?: number;
}

export interface GeminiStructuredRequest {
  systemInstruction: string;
  userPrompt: string;
  jsonSchema: Record<string, unknown>;
  temperature?: number;
  maxOutputTokens?: number;
  signal?: AbortSignal;
}

export interface GeminiRawResponse {
  model: string;
  interactionId: string | null;
  rawText: string;
  usage: TokenUsageMetadata;
  latencyMs: number;
}

export function getGeminiRuntimeConfig(
  env: Record<string, string | undefined> = process.env,
): GeminiRuntimeConfig {
  const apiKey = env.GEMINI_API_KEY?.trim() ?? '';
  const model = env.GEMINI_MODEL?.trim() ?? '';

  if (!apiKey) {
    throw new GeminiProviderError(
      'MISSING_API_KEY',
      'Server GEMINI_API_KEY is missing. Configure GEMINI_API_KEY in server environment variables.',
      { statusCode: 503, retryable: false },
    );
  }

  if (!model) {
    throw new GeminiProviderError(
      'MISSING_MODEL',
      'Server GEMINI_MODEL is missing. Configure GEMINI_MODEL in server environment variables.',
      { statusCode: 503, retryable: false },
    );
  }

  return { apiKey, model };
}

function defaultClientFactory(apiKey: string): GeminiInteractionClient {
  const ai = new GoogleGenAI({ apiKey });
  return ai as unknown as GeminiInteractionClient;
}

function extractTextFromInteraction(result: {
  output_text?: string;
  steps?: Array<{ type?: string; content?: unknown }>;
}): string {
  if (typeof result.output_text === 'string' && result.output_text.trim().length > 0) {
    return result.output_text.trim();
  }

  if (Array.isArray(result.steps)) {
    const collected: string[] = [];
    for (const step of result.steps) {
      if (typeof step.content === 'string') {
        collected.push(step.content);
      } else if (Array.isArray(step.content)) {
        for (const item of step.content) {
          if (
            item &&
            typeof item === 'object' &&
            typeof (item as Record<string, unknown>).text === 'string'
          ) {
            collected.push((item as Record<string, unknown>).text as string);
          }
        }
      } else if (
        step.content &&
        typeof step.content === 'object' &&
        typeof (step.content as Record<string, unknown>).text === 'string'
      ) {
        collected.push((step.content as Record<string, unknown>).text as string);
      }
    }
    const joined = collected.join('\n').trim();
    if (joined) return joined;
  }

  return '';
}

function waitWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(
        new GeminiProviderError('ABORTED', 'Request cancelled before retry backoff.', {
          statusCode: 499,
          retryable: false,
        }),
      );
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(
        new GeminiProviderError('ABORTED', 'Request cancelled during retry backoff.', {
          statusCode: 499,
          retryable: false,
        }),
      );
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export class GeminiClient {
  private readonly clientFactory: (apiKey: string) => GeminiInteractionClient;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly baseBackoffMs: number;
  private readonly maxRequestChars: number;
  private readonly maxResponseBytes: number;

  constructor(options: GeminiClientOptions = {}) {
    assertServerRuntime('GeminiClient');
    this.clientFactory = options.clientFactory ?? defaultClientFactory;
    this.timeoutMs = options.timeoutMs ?? 45_000;
    this.maxRetries = options.maxRetries ?? 2;
    this.baseBackoffMs = options.baseBackoffMs ?? 600;
    this.maxRequestChars = options.maxRequestChars ?? 160_000;
    this.maxResponseBytes = options.maxResponseBytes ?? 512 * 1024;
  }

  async createStructuredInteraction(
    request: GeminiStructuredRequest,
    envOverride?: Record<string, string | undefined>,
  ): Promise<GeminiRawResponse> {
    assertServerRuntime('GeminiClient.createStructuredInteraction');

    if (request.signal?.aborted) {
      throw new GeminiProviderError('ABORTED', 'Gemini request was cancelled.', {
        statusCode: 499,
        retryable: false,
      });
    }

    const totalRequestChars =
      request.systemInstruction.length + request.userPrompt.length;
    if (totalRequestChars > this.maxRequestChars) {
      throw new GeminiProviderError(
        'INVALID_REQUEST',
        `Request payload (${totalRequestChars} chars) exceeds maximum allowed limit (${this.maxRequestChars}).`,
        { statusCode: 400, retryable: false },
      );
    }

    const { apiKey, model } = getGeminiRuntimeConfig(envOverride);
    const client = this.clientFactory(apiKey);

    let lastError: GeminiProviderError | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
      if (request.signal?.aborted) {
        throw new GeminiProviderError('ABORTED', 'Gemini request was cancelled.', {
          statusCode: 499,
          retryable: false,
        });
      }

      const timeoutController = new AbortController();
      let timedOut = false;

      const onExternalAbort = () => timeoutController.abort();
      request.signal?.addEventListener('abort', onExternalAbort, { once: true });

      const timeoutTimer = setTimeout(() => {
        timedOut = true;
        timeoutController.abort();
      }, this.timeoutMs);

      const startedAt = Date.now();

      try {
        const result = await client.interactions.create(
          {
            model,
            input: request.userPrompt,
            system_instruction: request.systemInstruction,
            generation_config: {
              temperature: request.temperature ?? 0.1,
              max_output_tokens: request.maxOutputTokens ?? 4096,
            },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: request.jsonSchema,
            },
            store: false,
          },
          {
            timeout_ms: this.timeoutMs,
            maxRetries: 0,
            signal: timeoutController.signal,
          },
        );

        clearTimeout(timeoutTimer);
        request.signal?.removeEventListener('abort', onExternalAbort);

        const latencyMs = Date.now() - startedAt;
        const rawText = extractTextFromInteraction(result);

        if (!rawText) {
          throw new GeminiProviderError(
            'EMPTY_RESPONSE',
            'Gemini returned an empty response with no structured text output.',
            { statusCode: 422, retryable: false },
          );
        }

        const byteSize = Buffer.byteLength(rawText, 'utf8');
        if (byteSize > this.maxResponseBytes) {
          throw new GeminiProviderError(
            'OVERSIZED_RESPONSE',
            `Gemini response (${byteSize} bytes) exceeded the ${this.maxResponseBytes} byte limit.`,
            { statusCode: 422, retryable: false },
          );
        }

        const promptTokens = result.usage?.total_input_tokens ?? 0;
        const completionTokens = result.usage?.total_output_tokens ?? 0;
        const totalTokens = result.usage?.total_tokens ?? promptTokens + completionTokens;

        return {
          model,
          interactionId: result.id ?? null,
          rawText,
          usage: {
            promptTokens,
            completionTokens,
            totalTokens,
          },
          latencyMs,
        };
      } catch (error) {
        clearTimeout(timeoutTimer);
        request.signal?.removeEventListener('abort', onExternalAbort);

        const classified = classifyGeminiSdkError(
          error,
          timedOut && !request.signal?.aborted,
        );
        lastError = classified;

        if (!classified.retryable || attempt >= this.maxRetries) {
          throw classified;
        }

        // Bounded exponential backoff with tiny deterministic jitter
        const backoffMs = Math.min(
          8_000,
          this.baseBackoffMs * Math.pow(2, attempt) + Math.floor(Math.random() * 150),
        );
        await waitWithSignal(backoffMs, request.signal);
      }
    }

    throw (
      lastError ??
      new GeminiProviderError('SERVER_ERROR', 'Gemini extraction failed after retries.')
    );
  }
}
