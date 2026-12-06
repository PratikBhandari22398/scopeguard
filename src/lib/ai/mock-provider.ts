import {
  AIProviderError,
  type AICompletionRequest,
  type AICompletionResponse,
  type AIProvider,
} from './types';

/**
 * Safe development-only mock adapter.
 * Clearly marks all responses with `isMock: true` so downstream UI/API layers
 * never represent mock output as real AI inference.
 */
export class MockAIProvider implements AIProvider {
  readonly id = 'mock-development-adapter';
  readonly isMock = true;

  isConfigured(): boolean {
    return true;
  }

  async completeStructured<TOutput>(
    request: AICompletionRequest,
    validate: (rawJson: unknown) => TOutput,
  ): Promise<AICompletionResponse<TOutput>> {
    const started = Date.now();
    const stubPayload = this.buildStubPayload(request.capability);

    try {
      const parsed = validate(stubPayload);
      return {
        providerId: this.id,
        model: 'mock/deterministic-schema-stub',
        isMock: true,
        rawText: JSON.stringify(stubPayload),
        parsed,
        usage: {
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          estimatedCostUsd: 0,
        },
        latencyMs: Date.now() - started,
      };
    } catch (error) {
      throw new AIProviderError(
        'SCHEMA_VALIDATION_FAILED',
        this.id,
        error instanceof Error ? error.message : 'Mock payload failed Zod validation.',
      );
    }
  }

  private buildStubPayload(capability: AICompletionRequest['capability']): unknown {
    switch (capability) {
      case 'meeting_summarization':
        return {
          executiveSummary:
            '[MOCK] Deterministic development summary stub. No external AI call was made.',
          keyTopics: ['[MOCK] Scope baseline review'],
          openQuestionsCount: 1,
        };
      case 'requirement_extraction':
        return {
          requirements: [
            {
              proposedCode: 'REQ-MOCK-001',
              title: '[MOCK] Example extracted requirement',
              description:
                'Deterministic mock item returned by MockAIProvider for local schema verification.',
              category: 'functional',
              status: 'pending',
              aiConfidence: 0.75,
              evidenceAvailability: 'partial',
              supportingQuotes: [
                {
                  quote: '[MOCK] Sample transcript quote for pipeline validation.',
                  speaker: 'Mock Speaker',
                  timestampLabel: '00:01:15',
                },
              ],
            },
          ],
          warnings: ['MockAIProvider active — no real OpenRouter model was invoked.'],
        };
      case 'evidence_extraction':
        return {
          requirements: [],
          warnings: ['MockAIProvider active.'],
        };
      case 'decision_classification':
        return {
          decisions: [
            {
              title: '[MOCK] Example decision record',
              rationale: 'Mock rationale for schema verification.',
              decidedByLabel: 'Mock Stakeholder',
              status: 'pending_clarification',
            },
          ],
        };
      case 'contradiction_detection':
        return { contradictions: [] };
      case 'scope_comparison':
        return {
          changes: [
            {
              title: '[MOCK] Sample baseline delta',
              classification: 'pending',
              originalScopeText: 'Baseline placeholder',
              proposedScopeText: 'Proposed placeholder',
              impactSummary: 'Mock impact summary for pipeline testing.',
              aiConfidence: 0.5,
            },
          ],
        };
      case 'clarification_generation':
        return {
          questions: [
            {
              question: '[MOCK] Can you confirm the expected turnaround SLA?',
              context: 'Mock context generated without external AI.',
              relatedRequirementCode: 'REQ-MOCK-001',
            },
          ],
        };
      case 'impact_estimation':
        return {
          overallImpactLevel: 'moderate',
          affectedAreas: ['Deliverables', 'Timeline'],
          rationale: '[MOCK] Deterministic impact stub for local testing.',
          suggestedReviewPath: 'internal_clarification',
        };
    }
  }
}
