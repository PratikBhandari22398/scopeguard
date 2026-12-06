import {
  AI_PROMPT_TEMPLATES,
  MockAIProvider,
  OpenRouterAIProvider,
  aiClarificationOutputSchema,
  aiContradictionOutputSchema,
  aiDecisionClassificationOutputSchema,
  aiImpactEstimationOutputSchema,
  aiMeetingSummaryOutputSchema,
  aiRequirementExtractionOutputSchema,
  aiScopeComparisonOutputSchema,
  getAIConfiguration,
  type AICapability,
  type AIClarificationOutput,
  type AICompletionResponse,
  type AIContradictionOutput,
  type AIDecisionClassificationOutput,
  type AIImpactEstimationOutput,
  type AIMeetingSummaryOutput,
  type AIProvider,
  type AIRequirementExtractionOutput,
  type AIScopeComparisonOutput,
} from '@/lib/ai';
import { sanitizePlainText } from '@/lib/security/sanitize';

export interface IntelligenceService {
  summarizeMeeting(
    transcript: string,
  ): Promise<AICompletionResponse<AIMeetingSummaryOutput>>;
  extractRequirements(
    transcript: string,
  ): Promise<AICompletionResponse<AIRequirementExtractionOutput>>;
  mapEvidence(
    transcript: string,
    requirementTitles: string[],
  ): Promise<AICompletionResponse<AIRequirementExtractionOutput>>;
  classifyDecisions(
    transcript: string,
  ): Promise<AICompletionResponse<AIDecisionClassificationOutput>>;
  detectContradictions(
    transcript: string,
    priorDecisions: string[],
  ): Promise<AICompletionResponse<AIContradictionOutput>>;
  compareScopeAgainstBaseline(
    baselineSummary: string,
    candidateSummary: string,
  ): Promise<AICompletionResponse<AIScopeComparisonOutput>>;
  generateClarifications(
    ambiguousItems: string[],
  ): Promise<AICompletionResponse<AIClarificationOutput>>;
  estimateImpact(
    changeSummary: string,
  ): Promise<AICompletionResponse<AIImpactEstimationOutput>>;
}

export class ScopeGuardAIService implements IntelligenceService {
  private readonly provider: AIProvider;

  constructor(provider?: AIProvider) {
    this.provider = provider ?? new OpenRouterAIProvider();
  }

  private getRoutingOptions(capability: AICapability, modelOverride?: string) {
    const config = getAIConfiguration();
    const profile = config.routingProfiles[capability];
    return {
      capability,
      systemPrompt: AI_PROMPT_TEMPLATES[capability].systemPrompt,
      model: modelOverride ?? config.defaultModel,
      temperature: profile.temperature,
      maxTokens: profile.maxTokens,
    };
  }

  async summarizeMeeting(
    transcript: string,
  ): Promise<AICompletionResponse<AIMeetingSummaryOutput>> {
    const clean = sanitizePlainText(transcript);
    return this.provider.completeStructured(
      {
        ...this.getRoutingOptions('meeting_summarization'),
        userPrompt: `Transcript:\n${clean}`,
      },
      (raw) => aiMeetingSummaryOutputSchema.parse(raw),
    );
  }

  async extractRequirements(
    transcript: string,
  ): Promise<AICompletionResponse<AIRequirementExtractionOutput>> {
    const clean = sanitizePlainText(transcript);
    return this.provider.completeStructured(
      {
        ...this.getRoutingOptions('requirement_extraction'),
        userPrompt: `Transcript:\n${clean}`,
      },
      (raw) => aiRequirementExtractionOutputSchema.parse(raw),
    );
  }

  async mapEvidence(
    transcript: string,
    requirementTitles: string[],
  ): Promise<AICompletionResponse<AIRequirementExtractionOutput>> {
    const clean = sanitizePlainText(transcript);
    return this.provider.completeStructured(
      {
        ...this.getRoutingOptions('evidence_extraction'),
        userPrompt: `Requirements:\n${requirementTitles.join('\n')}\n\nTranscript:\n${clean}`,
      },
      (raw) => aiRequirementExtractionOutputSchema.parse(raw),
    );
  }

  async classifyDecisions(
    transcript: string,
  ): Promise<AICompletionResponse<AIDecisionClassificationOutput>> {
    const clean = sanitizePlainText(transcript);
    return this.provider.completeStructured(
      {
        ...this.getRoutingOptions('decision_classification'),
        userPrompt: `Transcript:\n${clean}`,
      },
      (raw) => aiDecisionClassificationOutputSchema.parse(raw),
    );
  }

  async detectContradictions(
    transcript: string,
    priorDecisions: string[],
  ): Promise<AICompletionResponse<AIContradictionOutput>> {
    const clean = sanitizePlainText(transcript);
    return this.provider.completeStructured(
      {
        ...this.getRoutingOptions('contradiction_detection'),
        userPrompt: `Prior decisions:\n${priorDecisions.join('\n')}\n\nNew transcript:\n${clean}`,
      },
      (raw) => aiContradictionOutputSchema.parse(raw),
    );
  }

  async compareScopeAgainstBaseline(
    baselineSummary: string,
    candidateSummary: string,
  ): Promise<AICompletionResponse<AIScopeComparisonOutput>> {
    return this.provider.completeStructured(
      {
        ...this.getRoutingOptions('scope_comparison'),
        userPrompt: `Approved Baseline:\n${sanitizePlainText(baselineSummary)}\n\nCandidate:\n${sanitizePlainText(candidateSummary)}`,
      },
      (raw) => aiScopeComparisonOutputSchema.parse(raw),
    );
  }

  async generateClarifications(
    ambiguousItems: string[],
  ): Promise<AICompletionResponse<AIClarificationOutput>> {
    return this.provider.completeStructured(
      {
        ...this.getRoutingOptions('clarification_generation'),
        userPrompt: `Ambiguous items:\n${ambiguousItems.map((i) => sanitizePlainText(i)).join('\n')}`,
      },
      (raw) => aiClarificationOutputSchema.parse(raw),
    );
  }

  async estimateImpact(
    changeSummary: string,
  ): Promise<AICompletionResponse<AIImpactEstimationOutput>> {
    return this.provider.completeStructured(
      {
        ...this.getRoutingOptions('impact_estimation'),
        userPrompt: `Proposed Change:\n${sanitizePlainText(changeSummary)}`,
      },
      (raw) => aiImpactEstimationOutputSchema.parse(raw),
    );
  }
}

export function createDevelopmentMockAIService(): ScopeGuardAIService {
  return new ScopeGuardAIService(new MockAIProvider());
}
