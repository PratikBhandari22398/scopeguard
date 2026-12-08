import { assertServerRuntime } from '@/lib/security/env';
import { getAIConfiguration } from './config';
import { GeminiProviderError } from './errors/gemini-error';
import { GeminiClient, type GeminiClientOptions } from './gemini-client';
import {
  ACTION_ITEM_EXTRACTION_PROMPT_VERSION,
  ACTION_ITEM_EXTRACTION_SYSTEM_INSTRUCTION,
  buildActionItemExtractionUserPrompt,
} from './prompts/action-item-extraction';
import {
  GEMINI_ACTION_ITEM_EXTRACTION_JSON_SCHEMA,
  geminiActionItemExtractionResponseSchema,
  type GeminiActionItemExtractionResponse,
} from './schemas/action-item-extraction';
import type { AICompletionResponse, TokenUsageMetadata } from './types';

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced?.[1] ? fenced[1].trim() : trimmed;
}

export class GeminiActionItemProvider {
  readonly id = 'gemini';
  readonly promptVersion = ACTION_ITEM_EXTRACTION_PROMPT_VERSION;
  private readonly client: GeminiClient;

  constructor(clientOrOptions?: GeminiClient | GeminiClientOptions) {
    assertServerRuntime('GeminiActionItemProvider');
    this.client =
      clientOrOptions instanceof GeminiClient
        ? clientOrOptions
        : new GeminiClient(clientOrOptions);
  }

  async extractActionItems(params: {
    projectName: string;
    meetingTitle: string;
    transcriptText: string;
    signal?: AbortSignal;
  }): Promise<AICompletionResponse<GeminiActionItemExtractionResponse>> {
    assertServerRuntime('GeminiActionItemProvider.extractActionItems');
    const config = getAIConfiguration();
    const profile = config.routingProfiles.requirement_extraction;
    const userPrompt = buildActionItemExtractionUserPrompt(params);

    const result = await this.client.createStructuredInteraction({
      systemInstruction: ACTION_ITEM_EXTRACTION_SYSTEM_INSTRUCTION,
      userPrompt,
      jsonSchema: GEMINI_ACTION_ITEM_EXTRACTION_JSON_SCHEMA,
      temperature: profile.temperature,
      maxOutputTokens: Math.max(profile.maxTokens, 4096),
      signal: params.signal,
    });

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(stripJsonCodeFences(result.rawText));
    } catch {
      throw new GeminiProviderError(
        'INVALID_JSON',
        'Gemini returned malformed JSON during action item extraction.',
        { statusCode: 422, retryable: false },
      );
    }

    const validated = geminiActionItemExtractionResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new GeminiProviderError(
        'SCHEMA_VALIDATION_FAILED',
        `Gemini action item output failed validation: ${validated.error.issues[0]?.message ?? 'unknown'}`,
        { statusCode: 422, retryable: false },
      );
    }

    const usage: TokenUsageMetadata = {
      promptTokens: result.usage.promptTokens,
      completionTokens: result.usage.completionTokens,
      totalTokens: result.usage.totalTokens,
    };

    return {
      providerId: this.id,
      model: result.model,
      isMock: false,
      rawText: result.rawText,
      parsed: validated.data,
      usage,
      latencyMs: result.latencyMs,
    };
  }
}
