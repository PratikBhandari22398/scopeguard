import { describe, expect, it } from 'vitest';
import { AIProviderError, OpenRouterAIProvider } from '@/lib/ai';
import {
  ScopeGuardAIService,
  createDevelopmentMockAIService,
} from '@/services/ai/ai.service';

describe('AI Service & Provider Foundation', () => {
  it('validates structured outputs through MockAIProvider with isMock=true', async () => {
    const ai = createDevelopmentMockAIService();
    const result = await ai.extractRequirements(
      'Client confirmed dispatcher role and requested PDF manifest export.',
    );

    expect(result.isMock).toBe(true);
    expect(result.parsed.requirements.length).toBeGreaterThan(0);
    expect(result.usage.totalTokens).toBe(0);
  });

  it('throws NOT_CONFIGURED or UNIMPLEMENTED_NETWORK_CALL when OpenRouter is invoked in foundation mode', async () => {
    const ai = new ScopeGuardAIService(new OpenRouterAIProvider());
    await expect(
      ai.summarizeMeeting('Sample meeting transcript content for test.'),
    ).rejects.toBeInstanceOf(AIProviderError);
  });
});
