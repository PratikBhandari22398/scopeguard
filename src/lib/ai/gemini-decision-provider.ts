import { assertServerRuntime } from '@/lib/security/env';
import { getAIConfiguration } from './config';
import { GeminiProviderError } from './errors/gemini-error';
import { GeminiClient, type GeminiClientOptions } from './gemini-client';
import {
  buildDecisionExtractionUserPrompt,
  DECISION_EXTRACTION_PROMPT_VERSION,
  DECISION_EXTRACTION_SYSTEM_INSTRUCTION,
} from './prompts/decision-extraction';
import {
  GEMINI_DECISION_EXTRACTION_JSON_SCHEMA,
  geminiDecisionExtractionResponseSchema,
  type GeminiDecisionExtractionResponse,
} from './schemas/decision-extraction';
import type { AICompletionResponse, TokenUsageMetadata } from './types';

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced?.[1] ? fenced[1].trim() : trimmed;
}

export class GeminiDecisionProvider {
  readonly id = 'gemini';
  readonly promptVersion = DECISION_EXTRACTION_PROMPT_VERSION;
  private readonly client: GeminiClient;

  constructor(clientOrOptions?: GeminiClient | GeminiClientOptions) {
    assertServerRuntime('GeminiDecisionProvider');
    this.client =
      clientOrOptions instanceof GeminiClient
        ? clientOrOptions
        : new GeminiClient(clientOrOptions);
  }

  async extractDecisions(params: {
    projectName: string;
    meetingTitle?: string | null;
    transcriptText?: string | null;
    requirementsSummary: string;
    signal?: AbortSignal;
  }): Promise<AICompletionResponse<GeminiDecisionExtractionResponse>> {
    assertServerRuntime('GeminiDecisionProvider.extractDecisions');
    const config = getAIConfiguration();
    const profile = config.routingProfiles.decision_classification;
    const userPrompt = buildDecisionExtractionUserPrompt(params);

    const result = await this.client.createStructuredInteraction({
      systemInstruction: DECISION_EXTRACTION_SYSTEM_INSTRUCTION,
      userPrompt,
      jsonSchema: GEMINI_DECISION_EXTRACTION_JSON_SCHEMA,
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
        'Gemini returned malformed JSON during decision extraction.',
        { statusCode: 422, retryable: false },
      );
    }

    const validated = geminiDecisionExtractionResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new GeminiProviderError(
        'SCHEMA_VALIDATION_FAILED',
        `Gemini decision output failed schema validation: ${validated.error.issues[0]?.message ?? 'unknown'}`,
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
