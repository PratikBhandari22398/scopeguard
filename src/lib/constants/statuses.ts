import type {
  ActionItemStatus,
  ApprovalStatus,
  DecisionStatus,
  EvidenceAvailability,
  MeetingStatus,
  ProjectStatus,
  RequirementStatus,
  ScopeChangeClassification,
} from '@/types/database';

export const REQUIREMENT_STATUS_META: Record<
  RequirementStatus,
  { label: string; tone: 'sage' | 'terracotta' | 'beige' | 'olive' | 'charcoal' }
> = {
  confirmed: { label: 'Confirmed', tone: 'sage' },
  unclear: { label: 'Unclear', tone: 'beige' },
  missing: { label: 'Missing Info', tone: 'terracotta' },
  contradictory: { label: 'Contradictory', tone: 'terracotta' },
  pending: { label: 'Pending Review', tone: 'olive' },
};

export const SCOPE_CHANGE_CLASSIFICATION_META: Record<
  ScopeChangeClassification,
  { label: string; tone: 'sage' | 'terracotta' | 'beige' | 'olive' | 'charcoal' }
> = {
  added: { label: 'Added Scope', tone: 'terracotta' },
  modified: { label: 'Modified', tone: 'olive' },
  removed: { label: 'Removed', tone: 'beige' },
  clarification: { label: 'Clarification', tone: 'sage' },
  contradiction: { label: 'Contradiction', tone: 'terracotta' },
  pending: { label: 'Pending Classification', tone: 'beige' },
};

export const APPROVAL_STATUS_META: Record<
  ApprovalStatus,
  { label: string; tone: 'sage' | 'terracotta' | 'beige' | 'olive' | 'charcoal' }
> = {
  draft: { label: 'Draft', tone: 'beige' },
  pending_review: { label: 'Pending Review', tone: 'olive' },
  approved: { label: 'Approved', tone: 'sage' },
  rejected: { label: 'Rejected', tone: 'terracotta' },
};

export const EVIDENCE_AVAILABILITY_META: Record<
  EvidenceAvailability,
  { label: string; tone: 'sage' | 'beige' | 'terracotta' }
> = {
  verified: { label: 'Evidence Verified', tone: 'sage' },
  partial: { label: 'Partial Evidence', tone: 'beige' },
  none: { label: 'No Evidence Yet', tone: 'terracotta' },
};

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; tone: 'sage' | 'beige' | 'olive' | 'charcoal' }
> = {
  active: { label: 'Active', tone: 'sage' },
  paused: { label: 'Paused', tone: 'beige' },
  completed: { label: 'Completed', tone: 'olive' },
  archived: { label: 'Archived', tone: 'charcoal' },
};

export const MEETING_STATUS_META: Record<
  MeetingStatus,
  { label: string; tone: 'sage' | 'beige' | 'olive' | 'terracotta' }
> = {
  planned: { label: 'Planned / Not Connected', tone: 'beige' },
  uploaded: { label: 'Transcript Uploaded', tone: 'olive' },
  transcribing: { label: 'Transcribing', tone: 'olive' },
  processing: { label: 'Processing', tone: 'olive' },
  completed: { label: 'Processed (Demo)', tone: 'sage' },
  failed: { label: 'Failed', tone: 'terracotta' },
};

export const DECISION_STATUS_META: Record<
  DecisionStatus,
  { label: string; tone: 'sage' | 'beige' | 'olive' | 'terracotta' }
> = {
  active: { label: 'Active Decision', tone: 'sage' },
  superseded: { label: 'Superseded', tone: 'beige' },
  revoked: { label: 'Revoked', tone: 'terracotta' },
  pending_clarification: { label: 'Pending Clarification', tone: 'olive' },
};

export const ACTION_ITEM_STATUS_META: Record<
  ActionItemStatus,
  { label: string; tone: 'sage' | 'beige' | 'olive' | 'terracotta' }
> = {
  open: { label: 'Open', tone: 'olive' },
  in_progress: { label: 'In Progress', tone: 'beige' },
  blocked: { label: 'Blocked', tone: 'terracotta' },
  completed: { label: 'Completed', tone: 'sage' },
};
