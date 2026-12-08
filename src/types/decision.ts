import type {
  DecisionHistoryAction,
  DecisionLifecycleStatus,
  DecisionStatus,
} from './database';

export interface DecisionHistoryEntry {
  id: string;
  organizationId: string;
  projectId: string;
  decisionId: string;
  actorUserId: string | null;
  action: DecisionHistoryAction;
  previousStatus: string | null;
  newStatus: string;
  notes: string | null;
  createdAt: string;
}

export interface Decision {
  id: string;
  organizationId?: string;
  projectId: string;
  projectName?: string;
  meetingId: string | null;
  meetingTitle?: string | null;
  requirementId?: string | null;
  requirementCode?: string | null;
  title: string;
  rationale: string;
  decidedByLabel: string | null;
  decidedAt: string;
  status: DecisionStatus;
  lifecycleStatus?: DecisionLifecycleStatus;
  ownerUserId?: string | null;
  evidenceQuote?: string | null;
  speaker?: string | null;
  timestampLabel?: string | null;
  extractionRunId?: string | null;
  aiConfidence?: number | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  reviewNotes?: string | null;
  createdBy?: string | null;
  supersedesDecisionId: string | null;
  createdAt: string;
  updatedAt: string;
  history?: DecisionHistoryEntry[];
  isDemoData?: boolean;
}

export interface DecisionDashboardStats {
  total: number;
  proposed: number;
  accepted: number;
  rejected: number;
  superseded: number;
}
