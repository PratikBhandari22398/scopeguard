import { assertServerRuntime } from '@/lib/security/env';
import { getAIConfiguration } from './config';
import { GeminiProviderError } from './errors/gemini-error';
import { GeminiClient, type GeminiClientOptions } from './gemini-client';
import {
  buildScopeComparisonUserPrompt,
  SCOPE_COMPARISON_PROMPT_VERSION,
  SCOPE_COMPARISON_SYSTEM_INSTRUCTION,
} from './prompts/scope-comparison';
import {
  GEMINI_SCOPE_COMPARISON_JSON_SCHEMA,
  geminiScopeComparisonResponseSchema,
  type GeminiScopeComparisonResponse,
} from './schemas/scope-comparison';
import type { AICompletionResponse, TokenUsageMetadata } from './types';

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced?.[1] ? fenced[1].trim() : trimmed;
}

export class GeminiScopeComparisonProvider {
  readonly id = 'gemini';
  readonly promptVersion = SCOPE_COMPARISON_PROMPT_VERSION;
  private readonly client: GeminiClient;

  constructor(clientOrOptions?: GeminiClient | GeminiClientOptions) {
    assertServerRuntime('GeminiScopeComparisonProvider');
    this.client =
      clientOrOptions instanceof GeminiClient
        ? clientOrOptions
        : new GeminiClient(clientOrOptions);
  }

  async compareAgainstBaseline(params: {
    projectName: string;
    baselineLabel: string;
    baselineSummary: string;
    acceptedDecisionsSummary: string;
    incomingText: string;
    signal?: AbortSignal;
  }): Promise<AICompletionResponse<GeminiScopeComparisonResponse>> {
    assertServerRuntime('GeminiScopeComparisonProvider.compareAgainstBaseline');
    const config = getAIConfiguration();
    const profile = config.routingProfiles.scope_comparison;
    const userPrompt = buildScopeComparisonUserPrompt(params);

    const result = await this.client.createStructuredInteraction({
      systemInstruction: SCOPE_COMPARISON_SYSTEM_INSTRUCTION,
      userPrompt,
      jsonSchema: GEMINI_SCOPE_COMPARISON_JSON_SCHEMA,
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
        'Gemini returned malformed JSON during scope comparison.',
        { statusCode: 422, retryable: false },
      );
    }

    const validated = geminiScopeComparisonResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new GeminiProviderError(
        'SCHEMA_VALIDATION_FAILED',
        `Gemini scope comparison failed validation: ${validated.error.issues[0]?.message ?? 'unknown'}`,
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
