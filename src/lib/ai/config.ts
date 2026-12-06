import type { AICapability } from './types';

export interface ModelRoutingProfile {
  capability: AICapability;
  envOverrideKey?: string;
  temperature: number;
  maxTokens: number;
}

export interface AIConfiguration {
  provider: 'openrouter' | 'mock';
  openRouterBaseUrl: string;
  defaultModel: string | undefined;
  apiKeyConfigured: boolean;
  routingProfiles: Record<AICapability, ModelRoutingProfile>;
}

export function getAIConfiguration(): AIConfiguration {
  return {
    provider: process.env.OPENROUTER_API_KEY ? 'openrouter' : 'mock',
    openRouterBaseUrl: 'https://openrouter.ai/api/v1',
    defaultModel: process.env.OPENROUTER_MODEL || undefined,
    apiKeyConfigured: Boolean(process.env.OPENROUTER_API_KEY),
    routingProfiles: {
      meeting_summarization: {
        capability: 'meeting_summarization',
        temperature: 0.2,
        maxTokens: 1600,
      },
      requirement_extraction: {
        capability: 'requirement_extraction',
        temperature: 0.1,
        maxTokens: 3200,
      },
      evidence_extraction: {
        capability: 'evidence_extraction',
        temperature: 0.0,
        maxTokens: 2000,
      },
      decision_classification: {
        capability: 'decision_classification',
        temperature: 0.1,
        maxTokens: 1600,
      },
      contradiction_detection: {
        capability: 'contradiction_detection',
        temperature: 0.1,
        maxTokens: 2000,
      },
      scope_comparison: {
        capability: 'scope_comparison',
        temperature: 0.1,
        maxTokens: 2800,
      },
      clarification_generation: {
        capability: 'clarification_generation',
        temperature: 0.3,
        maxTokens: 1600,
      },
      impact_estimation: {
        capability: 'impact_estimation',
        temperature: 0.2,
        maxTokens: 1600,
      },
    },
  };
}
