import type {
  ActionItemPriority,
  ActionItemStatus,
  ApprovalStatus,
  ClarificationStatus,
  DeliverableStatus,
  ImpactCertainty,
  ScopeChangeClassification,
} from './database';

export interface ScopeBaselineSnapshot {
  capturedAt: string;
  label: string;
  requirements: Array<{
    id: string;
    code: string;
    title: string;
    description: string;
    category: string;
    extractionStatus: string;
    status: string;
    humanReviewStatus: ApprovalStatus;
  }>;
  decisions: Array<{
    id: string;
    title: string;
    rationale: string;
    lifecycleStatus: string;
    evidenceQuote: string | null;
  }>;
  deliverables: Array<{
    id: string;
    title: string;
    status: DeliverableStatus;
    dueDate: string | null;
  }>;
}

export interface ScopeVersion {
  id: string;
  organizationId?: string;
  projectId: string;
  versionNumber: number;
  label: string;
  isBaseline: boolean;
  approvalStatus: ApprovalStatus;
  snapshotJson: ScopeBaselineSnapshot | Record<string, unknown>;
  createdBy: string | null;
  lockedAt: string | null;
  createdAt: string;
  isDemoData?: boolean;
}

export interface ScopeChangeEvidenceQuote {
  quote: string;
  speaker?: string | null;
  timestamp?: string | null;
  source?: string | null;
}

export interface ScopeChange {
  id: string;
  organizationId?: string;
  projectId: string;
  projectName?: string;
  baseVersionId: string | null;
  baseVersionLabel?: string | null;
  sourceMeetingId: string | null;
  sourceMeetingTitle?: string | null;
  targetRequirementId: string | null;
  targetRequirementCode?: string | null;
  decisionId?: string | null;
  title: string;
  originalScopeText: string | null;
  proposedScopeText: string;
  classification: ScopeChangeClassification;
  impactSummary: string | null;
  explanation?: string | null;
  evidenceQuotes?: ScopeChangeEvidenceQuote[];
  effortImpact?: string | null;
  timelineImpact?: string | null;
  costImpact?: string | null;
  dependencyImpact?: string | null;
  impactCertainty?: ImpactCertainty;
  contradictionDetails?: string | null;
  aiConfidence: number | null;
  reviewStatus: ApprovalStatus;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  reviewNotes?: string | null;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface ScopeApproval {
  id: string;
  organizationId?: string;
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

export interface AcceptanceCriterion {
  id: string;
  organizationId?: string;
  projectId?: string;
  deliverableId: string;
  statement: string;
  isMet: boolean;
  verifiedBy: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Deliverable {
  id: string;
  organizationId?: string;
  projectId: string;
  projectName?: string;
  requirementId: string | null;
  requirementCode?: string | null;
  requirementTitle?: string | null;
  title: string;
  description: string | null;
  dueDate: string | null;
  approvalStatus: ApprovalStatus;
  status?: DeliverableStatus;
  ownerUserId?: string | null;
  ownerName?: string | null;
  progressPercent?: number;
  createdBy?: string | null;
  acceptanceCriteria: AcceptanceCriterion[];
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface ActionItem {
  id: string;
  organizationId?: string;
  projectId: string;
  projectName?: string;
  requirementId: string | null;
  requirementCode?: string | null;
  meetingId: string | null;
  meetingTitle?: string | null;
  decisionId?: string | null;
  decisionTitle?: string | null;
  title: string;
  description?: string | null;
  priority?: ActionItemPriority;
  assigneeName: string | null;
  assigneeUserId: string | null;
  dueDate: string | null;
  status: ActionItemStatus;
  sourceQuote?: string | null;
  speaker?: string | null;
  timestampLabel?: string | null;
  extractionRunId?: string | null;
  createdBy?: string | null;
  isOverdue?: boolean;
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface ClarificationQuestion {
  id: string;
  organizationId?: string;
  projectId: string;
  requirementId: string | null;
  requirementCode?: string | null;
  meetingId: string | null;
  question: string;
  context: string | null;
  answer: string | null;
  status: ClarificationStatus;
  askedBy?: string | null;
  answeredBy?: string | null;
  answeredAt?: string | null;
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface DynamicProjectBrief {
  generatedAt: string;
  project: {
    id: string;
    name: string;
    clientName: string;
    status: string;
    priority: string;
    description: string | null;
    targetEndDate: string | null;
    startDate: string | null;
  };
  executiveSummary: {
    overview: string;
    totalRequirements: number;
    approvedRequirements: number;
    pendingRequirements: number;
    activeBaselineLabel: string | null;
    activeBaselineLockedAt: string | null;
    openScopeChanges: number;
    deliverablesCompleted: number;
    totalDeliverables: number;
    openActionItems: number;
    overdueActionItems: number;
    openClarifications: number;
  };
  objectives: string[];
  approvedScope: {
    activeVersion: ScopeVersion | null;
    requirements: Array<{
      id: string;
      code: string;
      title: string;
      description: string;
      category: string;
      priority: string;
      clientApprovalStatus: ApprovalStatus;
      humanReviewStatus: ApprovalStatus;
    }>;
  };
  deliverables: Deliverable[];
  decisions: DecisionSummaryItem[];
  clarifications: ClarificationQuestion[];
  actionItems: ActionItem[];
  timelineMilestones: Array<{
    date: string;
    kind: 'target_end' | 'deliverable_due' | 'action_due' | 'baseline_locked';
    title: string;
    status: string;
  }>;
  risksAndDependencies: Array<{
    source: 'scope_change' | 'requirement' | 'deliverable' | 'action_item';
    severity: 'high' | 'medium' | 'low';
    title: string;
    detail: string;
    certainty: ImpactCertainty;
  }>;
  scopeChanges: ScopeChange[];
  approvals: ScopeApproval[];
}

export interface DecisionSummaryItem {
  id: string;
  title: string;
  rationale: string;
  lifecycleStatus: string;
  decidedByLabel: string | null;
  decidedAt: string;
  evidenceQuote: string | null;
}
