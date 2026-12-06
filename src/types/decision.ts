import type { DecisionStatus } from './database';

export interface Decision {
  id: string;
  projectId: string;
  meetingId: string | null;
  meetingTitle?: string;
  title: string;
  rationale: string;
  decidedByLabel: string | null;
  decidedAt: string;
  status: DecisionStatus;
  supersedesDecisionId: string | null;
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}
