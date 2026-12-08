import { assertServerRuntime } from '@/lib/security/env';
import { getAIConfiguration } from './config';
import { GeminiProviderError } from './errors/gemini-error';
import { GeminiClient, type GeminiClientOptions } from './gemini-client';
import { aiMeetingSummaryOutputSchema } from './schemas';
import type { AICompletionResponse, TokenUsageMetadata } from './types';
import { z } from 'zod';

export type GeminiMeetingSummaryOutput = z.infer<typeof aiMeetingSummaryOutputSchema>;

const MEETING_SUMMARY_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['executiveSummary', 'keyTopics', 'openQuestionsCount'],
  properties: {
    executiveSummary: { type: 'string' },
    keyTopics: {
      type: 'array',
      items: { type: 'string' },
    },
    openQuestionsCount: { type: 'integer', minimum: 0 },
  },
} as const;

const SYSTEM_INSTRUCTION = `You are ScopeGuard's Meeting Summary Analyst.
Summarize the supplied meeting transcript concisely and accurately for a project delivery team.
Strict rules:
1. Only summarize facts, requests, decisions, and open questions explicitly present in the transcript.
2. Never invent commitments, dates, or approvals.
3. Keep executiveSummary to 2-4 clear sentences highlighting the main purpose, key agreements, and unresolved items.`;

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced?.[1] ? fenced[1].trim() : trimmed;
}

export class GeminiMeetingSummaryProvider {
  readonly id = 'gemini';
  private readonly client: GeminiClient;

  constructor(clientOrOptions?: GeminiClient | GeminiClientOptions) {
    assertServerRuntime('GeminiMeetingSummaryProvider');
    this.client =
      clientOrOptions instanceof GeminiClient
        ? clientOrOptions
        : new GeminiClient(clientOrOptions);
  }

  async summarizeTranscript(params: {
    projectName: string;
    meetingTitle: string;
    transcriptText: string;
    signal?: AbortSignal;
  }): Promise<AICompletionResponse<GeminiMeetingSummaryOutput>> {
    assertServerRuntime('GeminiMeetingSummaryProvider.summarizeTranscript');
    const config = getAIConfiguration();
    const profile = config.routingProfiles.meeting_summarization;

    const userPrompt = [
      `Project: ${params.projectName}`,
      `Meeting: ${params.meetingTitle}`,
      `Transcript:\n${params.transcriptText.slice(0, 28000)}`,
      'Return valid JSON matching the schema.',
    ].join('\n\n');

    const result = await this.client.createStructuredInteraction({
      systemInstruction: SYSTEM_INSTRUCTION,
      userPrompt,
      jsonSchema: MEETING_SUMMARY_JSON_SCHEMA,
      temperature: profile.temperature,
      maxOutputTokens: Math.max(profile.maxTokens, 1600),
      signal: params.signal,
    });

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(stripJsonCodeFences(result.rawText));
    } catch {
      throw new GeminiProviderError(
        'INVALID_JSON',
        'Gemini returned malformed JSON during meeting summarization.',
        { statusCode: 422, retryable: false },
      );
    }

    const validated = aiMeetingSummaryOutputSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new GeminiProviderError(
        'SCHEMA_VALIDATION_FAILED',
        `Gemini meeting summary failed validation: ${validated.error.issues[0]?.message ?? 'unknown'}`,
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
