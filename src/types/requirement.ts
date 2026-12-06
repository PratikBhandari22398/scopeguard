import type { ApprovalStatus, EvidenceAvailability, RequirementStatus } from './database';

/**
 * Distinct assessment dimensions for every requirement.
 * AI extraction confidence, evidence availability, human review,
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
  requirementId: string;
  meetingId: string | null;
  quote: string;
  speaker: string | null;
  timestampLabel: string | null;
  sourceReference: string | null;
  createdAt: string;
}

export interface Requirement extends RequirementGovernanceState {
  id: string;
  projectId: string;
  sourceMeetingId: string | null;
  code: string;
  title: string;
  description: string;
  category: string;
  status: RequirementStatus;
  evidenceCount?: number;
  evidence?: RequirementEvidence[];
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}
