export type AICapability =
  | 'meeting_summarization'
  | 'requirement_extraction'
  | 'evidence_extraction'
  | 'decision_classification'
  | 'contradiction_detection'
  | 'scope_comparison'
  | 'clarification_generation'
  | 'impact_estimation';

export interface TokenUsageMetadata {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd?: number;
}

export interface AICompletionRequest {
  capability: AICapability;
  systemPrompt: string;
  userPrompt: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AICompletionResponse<TOutput = unknown> {
  providerId: string;
  model: string;
  isMock: boolean;
  rawText: string;
  parsed: TOutput;
  usage: TokenUsageMetadata;
  latencyMs: number;
}

export class AIProviderError extends Error {
  readonly code:
    | 'NOT_CONFIGURED'
    | 'UNIMPLEMENTED_NETWORK_CALL'
    | 'SCHEMA_VALIDATION_FAILED'
    | 'PROVIDER_ERROR';
  readonly providerId: string;

  constructor(
    code:
      | 'NOT_CONFIGURED'
      | 'UNIMPLEMENTED_NETWORK_CALL'
      | 'SCHEMA_VALIDATION_FAILED'
      | 'PROVIDER_ERROR',
    providerId: string,
    message: string,
  ) {
    super(message);
    this.name = 'AIProviderError';
    this.code = code;
    this.providerId = providerId;
  }
}

export interface AIProvider {
  readonly id: string;
  readonly isMock: boolean;
  isConfigured(): boolean;
  completeStructured<TOutput>(
    request: AICompletionRequest,
    validate: (rawJson: unknown) => TOutput,
  ): Promise<AICompletionResponse<TOutput>>;
}
