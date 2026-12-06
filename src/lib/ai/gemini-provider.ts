import { assertServerRuntime } from '@/lib/security/env';
import { getAIConfiguration } from './config';
import { GeminiProviderError } from './errors/gemini-error';
import { GeminiClient, type GeminiClientOptions } from './gemini-client';
import {
  buildRequirementExtractionUserPrompt,
  REQUIREMENT_EXTRACTION_PROMPT_VERSION,
  REQUIREMENT_EXTRACTION_SYSTEM_INSTRUCTION,
} from './prompts/requirement-extraction';
import {
  GEMINI_REQUIREMENT_EXTRACTION_JSON_SCHEMA,
  geminiExtractionResponseSchema,
  type GeminiExtractionResponse,
} from './schemas/requirement-extraction';
import type { AICompletionResponse, TokenUsageMetadata } from './types';

export interface StructuredRequirementProvider {
  readonly id: string;
  readonly promptVersion: string;
  extractFromTranscriptChunk(params: {
    meetingTitle: string;
    chunkIndex: number;
    totalChunks: number;
    chunkText: string;
    signal?: AbortSignal;
  }): Promise<AICompletionResponse<GeminiExtractionResponse>>;
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced?.[1] ? fenced[1].trim() : trimmed;
}

export class GeminiRequirementProvider implements StructuredRequirementProvider {
  readonly id = 'gemini';
  readonly promptVersion = REQUIREMENT_EXTRACTION_PROMPT_VERSION;
  private readonly client: GeminiClient;

  constructor(clientOrOptions?: GeminiClient | GeminiClientOptions) {
    assertServerRuntime('GeminiRequirementProvider');
    this.client =
      clientOrOptions instanceof GeminiClient
        ? clientOrOptions
        : new GeminiClient(clientOrOptions);
  }

  async extractFromTranscriptChunk(params: {
    meetingTitle: string;
    chunkIndex: number;
    totalChunks: number;
    chunkText: string;
    signal?: AbortSignal;
  }): Promise<AICompletionResponse<GeminiExtractionResponse>> {
    assertServerRuntime('GeminiRequirementProvider.extractFromTranscriptChunk');

    const aiConfig = getAIConfiguration();
    const profile = aiConfig.routingProfiles.requirement_extraction;

    const userPrompt = buildRequirementExtractionUserPrompt({
      meetingTitle: params.meetingTitle,
      chunkIndex: params.chunkIndex,
      totalChunks: params.totalChunks,
      chunkText: params.chunkText,
    });

    const rawResponse = await this.client.createStructuredInteraction({
      systemInstruction: REQUIREMENT_EXTRACTION_SYSTEM_INSTRUCTION,
      userPrompt,
      jsonSchema: GEMINI_REQUIREMENT_EXTRACTION_JSON_SCHEMA,
      temperature: profile.temperature,
      maxOutputTokens: Math.max(profile.maxTokens, 4096),
      signal: params.signal,
    });

    const jsonText = stripJsonCodeFences(rawResponse.rawText);

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(jsonText);
    } catch {
      throw new GeminiProviderError(
        'INVALID_JSON',
        'Gemini returned malformed JSON that could not be parsed.',
        { statusCode: 422, retryable: false },
      );
    }

    const zodResult = geminiExtractionResponseSchema.safeParse(parsedJson);
    if (!zodResult.success) {
      throw new GeminiProviderError(
        'SCHEMA_VALIDATION_FAILED',
        `Gemini JSON output failed schema validation: ${zodResult.error.issues
          .slice(0, 3)
          .map((i) => `${i.path.join('.') || 'root'}: ${i.message}`)
          .join('; ')}`,
        { statusCode: 422, retryable: false },
      );
    }

    const usage: TokenUsageMetadata = {
      promptTokens: rawResponse.usage.promptTokens,
      completionTokens: rawResponse.usage.completionTokens,
      totalTokens: rawResponse.usage.totalTokens,
    };

    return {
      providerId: this.id,
      model: rawResponse.model,
      isMock: false,
      rawText: rawResponse.rawText,
      parsed: zodResult.data,
      usage,
      latencyMs: rawResponse.latencyMs,
    };
  }
}
