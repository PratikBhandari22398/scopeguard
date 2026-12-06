import type {
  ApprovalStatus,
  EvidenceAvailability,
  EvidenceRole,
  EvidenceVerificationStatus,
  RequirementExtractionStatus,
  RequirementReviewAction,
  RequirementStatus,
} from './database';

export type RequirementCategorySlug =
  | 'functional'
  | 'non_functional'
  | 'feature'
  | 'pages_modules'
  | 'integrations'
  | 'ui_ux'
  | 'content'
  | 'technical_constraint'
  | 'deliverable'
  | 'deadline_milestone'
  | 'dependency'
  | 'budget_payment'
  | 'responsibility'
  | 'acceptance_criteria'
  | 'exclusion'
  | 'open_question';

/**
 * Distinct governance & assessment dimensions for every requirement.
 * AI extraction confidence/status, evidence availability, human review,
 * and client approval are intentionally kept separate and never merged.
 */
export interface RequirementGovernanceState {
  /** Model confidence score in [0, 1], or null if manually authored */
  aiConfidence: number | null;
  /** Whether supporting transcript/document evidence exists */
  evidenceAvailability: EvidenceAvailability;
  /** Internal team verification workflow state */
  humanReviewStatus: ApprovalStatus;
  /** External client sign-off state */
  clientApprovalStatus: ApprovalStatus;
}

export interface RequirementEvidence {
  id: string;
  organizationId?: string;
  projectId?: string;
  requirementId: string;
  meetingId: string | null;
  meetingTitle?: string | null;
  extractionRunId?: string | null;
  quote: string;
  speaker: string | null;
  timestampLabel: string | null;
  sourceReference: string | null;
  segmentId?: string | null;
  verificationStatus?: EvidenceVerificationStatus;
  evidenceRole?: EvidenceRole;
  chunkIndex?: number | null;
  createdAt: string;
}

export interface RequirementReview {
  id: string;
  requirementId: string;
  reviewerUserId: string | null;
  reviewerName?: string | null;
  reviewerEmail?: string | null;
  action: RequirementReviewAction;
  previousHumanReviewStatus: ApprovalStatus | null;
  newHumanReviewStatus: ApprovalStatus | null;
  previousDescription: string | null;
  newDescription: string | null;
  reviewNotes: string | null;
  createdAt: string;
}

export interface AiExtractionRun {
  id: string;
  organizationId: string;
  projectId: string;
  meetingId: string;
  provider: string;
  model: string;
  promptVersion: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  inputHash: string;
  chunkCount: number;
  extractedCount: number;
  deduplicatedCount: number;
  usageMetadata: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    latencyMs?: number;
  };
  errorCode: string | null;
  errorMessage: string | null;
  startedAt: string;
  completedAt: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Requirement extends RequirementGovernanceState {
  id: string;
  organizationId?: string;
  projectId: string;
  sourceMeetingId: string | null;
  sourceMeetingTitle?: string | null;
  extractionRunId?: string | null;
  code: string;
  title: string;
  description: string;
  category: string;
  status: RequirementStatus;
  extractionStatus?: RequirementExtractionStatus;
  originalAiTitle?: string | null;
  originalAiDescription?: string | null;
  originalAiPayload?: Record<string, unknown>;
  dedupeKey?: string | null;
  contradictionSummary?: string | null;
  reviewNotes?: string | null;
  reviewedBy?: string | null;
  reviewedByName?: string | null;
  reviewedByEmail?: string | null;
  reviewedAt?: string | null;
  evidenceCount?: number;
  evidence?: RequirementEvidence[];
  reviews?: RequirementReview[];
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface RequirementDashboardStats {
  total: number;
  pendingReview: number;
  confirmed: number;
  rejected: number;
  unclear: number;
  contradictory: number;
}

export interface RequirementListQuery {
  search?: string;
  category?: string;
  reviewStatus?: ApprovalStatus | 'all';
  extractionStatus?: RequirementExtractionStatus | 'all';
  meetingId?: string;
  sortBy?: 'newest' | 'confidence_desc' | 'code_asc' | 'review_status';
  page?: number;
  pageSize?: number;
}

export interface PaginatedRequirementsResult {
  items: Requirement[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  stats: RequirementDashboardStats;
}
