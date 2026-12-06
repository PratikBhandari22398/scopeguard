import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  GeminiClient,
  GeminiProviderError,
  GeminiRequirementProvider,
  getGeminiRuntimeConfig,
  type GeminiInteractionClient,
} from '@/lib/ai';

describe('Gemini Client & Provider (Section 11.A)', () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;

  afterEach(() => {
    process.env.GEMINI_API_KEY = originalKey;
    process.env.GEMINI_MODEL = originalModel;
    vi.restoreAllMocks();
  });

  it('1-3. initializes client with configured env and throws cleanly when key or model is missing', () => {
    expect(() =>
      getGeminiRuntimeConfig({ GEMINI_MODEL: 'gemini-2.5-flash' }),
    ).toThrowError(/GEMINI_API_KEY/);

    expect(() =>
      getGeminiRuntimeConfig({ GEMINI_API_KEY: 'test-key-value' }),
    ).toThrowError(/GEMINI_MODEL/);

    const resolved = getGeminiRuntimeConfig({
      GEMINI_API_KEY: 'test-key-value',
      GEMINI_MODEL: 'gemini-2.5-flash',
    });
    expect(resolved).toEqual({
      apiKey: 'test-key-value',
      model: 'gemini-2.5-flash',
    });
  });

  it('4 & 16. handles valid structured Gemini output and captures usage metadata', async () => {
    process.env.GEMINI_API_KEY = 'fake-server-key';
    process.env.GEMINI_MODEL = 'gemini-2.5-flash';

    const createSpy = vi.fn(async () => ({
      id: 'int-123',
      status: 'completed',
      output_text: JSON.stringify({
        requirements: [
          {
            title: 'Role-Based Access Control',
            description: 'Support Dispatcher and Finance Viewer roles.',
            category: 'functional',
            extractionStatus: 'explicitly_approved',
            aiConfidence: 0.94,
            contradictionSummary: null,
            evidenceQuotes: [
              {
                quote: 'We need Dispatcher and Finance Viewer roles for Day 1.',
                speaker: 'Client Lead',
                timestampLabel: '00:02:10',
                segmentId: 'seg-1',
                role: 'supporting',
              },
            ],
          },
        ],
        warnings: [],
      }),
      usage: {
        total_input_tokens: 412,
        total_output_tokens: 128,
        total_tokens: 540,
      },
    }));

    const mockClient: GeminiInteractionClient = {
      interactions: { create: createSpy },
    };

    const client = new GeminiClient({
      clientFactory: () => mockClient,
      baseBackoffMs: 1,
    });
    const provider = new GeminiRequirementProvider(client);

    const response = await provider.extractFromTranscriptChunk({
      meetingTitle: 'Kickoff',
      chunkIndex: 0,
      totalChunks: 1,
      chunkText:
        '[seg-1 | 00:02:10 | Client Lead]: We need Dispatcher and Finance Viewer roles for Day 1.',
    });

    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(response.providerId).toBe('gemini');
    expect(response.model).toBe('gemini-2.5-flash');
    expect(response.isMock).toBe(false);
    expect(response.parsed.requirements).toHaveLength(1);
    expect(response.usage).toEqual({
      promptTokens: 412,
      completionTokens: 128,
      totalTokens: 540,
    });
    expect(response.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it('5 & 6. rejects invalid JSON and Zod schema validation failures without retrying', async () => {
    process.env.GEMINI_API_KEY = 'fake-server-key';
    process.env.GEMINI_MODEL = 'gemini-2.5-flash';

    const badJsonCreate = vi.fn(async () => ({
      id: 'int-bad-json',
      output_text: '{not valid json',
    }));
    const providerBadJson = new GeminiRequirementProvider(
      new GeminiClient({
        clientFactory: () => ({ interactions: { create: badJsonCreate } }),
        baseBackoffMs: 1,
      }),
    );

    await expect(
      providerBadJson.extractFromTranscriptChunk({
        meetingTitle: 'Kickoff',
        chunkIndex: 0,
        totalChunks: 1,
        chunkText: 'Transcript content long enough.',
      }),
    ).rejects.toMatchObject({ code: 'INVALID_JSON', retryable: false });
    expect(badJsonCreate).toHaveBeenCalledTimes(1);

    const badSchemaCreate = vi.fn(async () => ({
      id: 'int-bad-schema',
      output_text: JSON.stringify({
        requirements: [
          {
            title: 'Missing fields and invalid category',
            description: 'Valid description',
            category: 'not_a_real_category',
            extractionStatus: 'requested',
            aiConfidence: 2.5,
          },
        ],
      }),
    }));
    const providerBadSchema = new GeminiRequirementProvider(
      new GeminiClient({
        clientFactory: () => ({ interactions: { create: badSchemaCreate } }),
        baseBackoffMs: 1,
      }),
    );

    await expect(
      providerBadSchema.extractFromTranscriptChunk({
        meetingTitle: 'Kickoff',
        chunkIndex: 0,
        totalChunks: 1,
        chunkText: 'Transcript content long enough.',
      }),
    ).rejects.toMatchObject({ code: 'SCHEMA_VALIDATION_FAILED', retryable: false });
  });

  it('7. does not retry authentication/permission errors and redacts credentials', async () => {
    process.env.GEMINI_API_KEY = 'AQ.SecretFakeTokenValue123456';
    process.env.GEMINI_MODEL = 'gemini-2.5-flash';

    const authFailCreate = vi.fn(async () => {
      const err = new Error(
        'Unauthorized for key AQ.SecretFakeTokenValue123456',
      ) as Error & {
        status: number;
      };
      err.status = 401;
      throw err;
    });

    const client = new GeminiClient({
      clientFactory: () => ({ interactions: { create: authFailCreate } }),
      maxRetries: 2,
      baseBackoffMs: 1,
    });

    let caught: unknown;
    try {
      await client.createStructuredInteraction({
        systemInstruction: 'sys',
        userPrompt: 'usr',
        jsonSchema: { type: 'object' },
      });
    } catch (e) {
      caught = e;
    }

    expect(caught).toBeInstanceOf(GeminiProviderError);
    expect((caught as GeminiProviderError).code).toBe('AUTHENTICATION_ERROR');
    expect((caught as GeminiProviderError).message).not.toContain(
      'AQ.SecretFakeTokenValue',
    );
    expect(authFailCreate).toHaveBeenCalledTimes(1);
  });

  it('8, 9, 11 & 12. retries transient 429 and 503 errors with backoff until success or exhaustion', async () => {
    process.env.GEMINI_API_KEY = 'fake-server-key';
    process.env.GEMINI_MODEL = 'gemini-2.5-flash';

    let calls = 0;
    const flakyCreate = vi.fn(async () => {
      calls += 1;
      if (calls === 1) {
        const err = new Error('429 Too Many Requests') as Error & { status: number };
        err.status = 429;
        throw err;
      }
      if (calls === 2) {
        const err = new Error('503 Service Unavailable') as Error & { status: number };
        err.status = 503;
        throw err;
      }
      return {
        id: 'int-recovered',
        output_text: '{"requirements":[],"warnings":[]}',
        usage: { total_input_tokens: 10, total_output_tokens: 5, total_tokens: 15 },
      };
    });

    const client = new GeminiClient({
      clientFactory: () => ({ interactions: { create: flakyCreate } }),
      maxRetries: 2,
      baseBackoffMs: 1,
    });

    const res = await client.createStructuredInteraction({
      systemInstruction: 'sys',
      userPrompt: 'usr',
      jsonSchema: { type: 'object' },
    });
    expect(flakyCreate).toHaveBeenCalledTimes(3);
    expect(res.interactionId).toBe('int-recovered');

    // Retry exhaustion test
    const alwaysRateLimited = vi.fn(async () => {
      const err = new Error('Quota exhausted') as Error & { status: number };
      err.status = 429;
      throw err;
    });
    const exhaustedClient = new GeminiClient({
      clientFactory: () => ({ interactions: { create: alwaysRateLimited } }),
      maxRetries: 2,
      baseBackoffMs: 1,
    });

    await expect(
      exhaustedClient.createStructuredInteraction({
        systemInstruction: 'sys',
        userPrompt: 'usr',
        jsonSchema: { type: 'object' },
      }),
    ).rejects.toMatchObject({ code: 'RATE_LIMITED', statusCode: 429 });
    expect(alwaysRateLimited).toHaveBeenCalledTimes(3);
  });

  it('10 & 13. classifies request timeouts and respects external AbortSignal cancellation', async () => {
    process.env.GEMINI_API_KEY = 'fake-server-key';
    process.env.GEMINI_MODEL = 'gemini-2.5-flash';

    const slowCreate = vi.fn(
      (_params: unknown, options?: { signal?: AbortSignal }) =>
        new Promise<never>((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () => {
            const err = new Error('Aborted');
            err.name = 'AbortError';
            reject(err);
          });
        }),
    );

    const timeoutClient = new GeminiClient({
      clientFactory: () => ({ interactions: { create: slowCreate } }),
      timeoutMs: 15,
      maxRetries: 0,
    });

    await expect(
      timeoutClient.createStructuredInteraction({
        systemInstruction: 'sys',
        userPrompt: 'usr',
        jsonSchema: { type: 'object' },
      }),
    ).rejects.toMatchObject({ code: 'TIMEOUT', statusCode: 504 });

    // Caller cancellation
    const controller = new AbortController();
    controller.abort();
    await expect(
      timeoutClient.createStructuredInteraction({
        systemInstruction: 'sys',
        userPrompt: 'usr',
        jsonSchema: { type: 'object' },
        signal: controller.signal,
      }),
    ).rejects.toMatchObject({ code: 'ABORTED', retryable: false });
  });

  it('14 & 15. rejects empty and oversized Gemini responses safely', async () => {
    process.env.GEMINI_API_KEY = 'fake-server-key';
    process.env.GEMINI_MODEL = 'gemini-2.5-flash';

    const emptyClient = new GeminiClient({
      clientFactory: () => ({
        interactions: { create: async () => ({ id: 'empty', output_text: '   ' }) },
      }),
      maxRetries: 0,
    });

    await expect(
      emptyClient.createStructuredInteraction({
        systemInstruction: 'sys',
        userPrompt: 'usr',
        jsonSchema: { type: 'object' },
      }),
    ).rejects.toMatchObject({ code: 'EMPTY_RESPONSE' });

    const oversizedClient = new GeminiClient({
      clientFactory: () => ({
        interactions: {
          create: async () => ({
            id: 'huge',
            output_text: JSON.stringify({ payload: 'x'.repeat(200) }),
          }),
        },
      }),
      maxResponseBytes: 50,
      maxRetries: 0,
    });

    await expect(
      oversizedClient.createStructuredInteraction({
        systemInstruction: 'sys',
        userPrompt: 'usr',
        jsonSchema: { type: 'object' },
      }),
    ).rejects.toMatchObject({ code: 'OVERSIZED_RESPONSE' });
  });
});
