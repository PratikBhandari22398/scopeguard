import type {
  ActionItemStatus,
  ApprovalStatus,
  ClarificationStatus,
  ScopeChangeClassification,
} from './database';

export interface ScopeVersion {
  id: string;
  projectId: string;
  versionNumber: number;
  label: string;
  isBaseline: boolean;
  approvalStatus: ApprovalStatus;
  snapshotJson: Record<string, unknown>;
  createdBy: string | null;
  lockedAt: string | null;
  createdAt: string;
  isDemoData?: boolean;
}

export interface ScopeChange {
  id: string;
  projectId: string;
  baseVersionId: string | null;
  sourceMeetingId: string | null;
  sourceMeetingTitle?: string;
  targetRequirementId: string | null;
  title: string;
  originalScopeText: string | null;
  proposedScopeText: string;
  classification: ScopeChangeClassification;
  impactSummary: string | null;
  aiConfidence: number | null;
  reviewStatus: ApprovalStatus;
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface ScopeApproval {
  id: string;
  projectId: string;
  scopeVersionId: string | null;
  scopeChangeId: string | null;
  status: ApprovalStatus;
  decidedBy: string | null;
  decidedByName: string | null;
  decisionNotes: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface Deliverable {
  id: string;
  projectId: string;
  requirementId: string | null;
  requirementCode?: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  approvalStatus: ApprovalStatus;
  acceptanceCriteria: AcceptanceCriterion[];
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface AcceptanceCriterion {
  id: string;
  deliverableId: string;
  statement: string;
  isMet: boolean;
  verifiedBy: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActionItem {
  id: string;
  projectId: string;
  requirementId: string | null;
  requirementCode?: string;
  meetingId: string | null;
  title: string;
  assigneeName: string | null;
  assigneeUserId: string | null;
  dueDate: string | null;
  status: ActionItemStatus;
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface ClarificationQuestion {
  id: string;
  projectId: string;
  requirementId: string | null;
  meetingId: string | null;
  question: string;
  context: string | null;
  answer: string | null;
  status: ClarificationStatus;
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}
