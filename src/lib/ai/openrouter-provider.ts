import { assertServerRuntime } from '@/lib/security/env';
import { getAIConfiguration } from './config';
import {
  AIProviderError,
  type AICompletionRequest,
  type AICompletionResponse,
  type AIProvider,
} from './types';

/**
 * OpenRouter AI gateway adapter.
 * Foundation implementation: validates server-side configuration and model settings
 * without making live paid API calls until Phase 3/4 activation.
 */
export class OpenRouterAIProvider implements AIProvider {
  readonly id = 'openrouter';
  readonly isMock = false;

  isConfigured(): boolean {
    const config = getAIConfiguration();
    return Boolean(config.openRouterApiKeyConfigured && process.env.OPENROUTER_MODEL);
  }

  async completeStructured<TOutput>(
    request: AICompletionRequest,
    _validate: (rawJson: unknown) => TOutput,
  ): Promise<AICompletionResponse<TOutput>> {
    assertServerRuntime('OpenRouterAIProvider');

    const config = getAIConfiguration();
    const model = request.model ?? process.env.OPENROUTER_MODEL;

    if (!config.openRouterApiKeyConfigured || !model) {
      throw new AIProviderError(
        'NOT_CONFIGURED',
        this.id,
        'OpenRouter is not configured. Set OPENROUTER_API_KEY and OPENROUTER_MODEL on the server.',
      );
    }

    // Live OpenRouter HTTP execution will be enabled in Phase 3 (Meeting Intelligence)
    // once Supabase persistence and billing/rate-limit guardrails are active.
    throw new AIProviderError(
      'UNIMPLEMENTED_NETWORK_CALL',
      this.id,
      `OpenRouter live execution for "${request.capability}" (model: ${model}) is scaffolded for Phase 3 and intentionally disabled during foundation setup.`,
    );
  }
}
