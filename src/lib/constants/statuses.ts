import type {
  ActionItemPriority,
  ActionItemStatus,
  ApprovalStatus,
  ClarificationStatus,
  DecisionLifecycleStatus,
  DecisionStatus,
  DeliverableStatus,
  EvidenceAvailability,
  ImpactCertainty,
  MeetingStatus,
  ProjectMemberRole,
  ProjectPriority,
  ProjectSourceType,
  ProjectStatus,
  RequirementExtractionStatus,
  RequirementStatus,
  ScopeChangeClassification,
} from '@/types/database';
import type { RequirementCategorySlug } from '@/types/requirement';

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

export const REQUIREMENT_EXTRACTION_STATUS_META: Record<
  RequirementExtractionStatus,
  { label: string; tone: 'sage' | 'terracotta' | 'beige' | 'olive' | 'charcoal' }
> = {
  explicitly_approved: { label: 'Explicitly Approved (AI Signal)', tone: 'sage' },
  requested: { label: 'Requested', tone: 'olive' },
  proposed: { label: 'Proposed', tone: 'beige' },
  discussed: { label: 'Discussed', tone: 'beige' },
  unclear: { label: 'Unclear / Ambiguous', tone: 'terracotta' },
  rejected: { label: 'Rejected / Excluded', tone: 'charcoal' },
  contradictory: { label: 'Contradictory', tone: 'terracotta' },
};

export const REQUIREMENT_CATEGORY_LABELS: Record<RequirementCategorySlug, string> = {
  functional: 'Functional Requirements',
  non_functional: 'Non-Functional Requirements',
  feature: 'Features & Functionality',
  pages_modules: 'Pages, Screens & Modules',
  integrations: 'Integrations & External Services',
  ui_ux: 'UI/UX & Design Requirements',
  content: 'Content Requirements',
  technical_constraint: 'Technical Constraints',
  deliverable: 'Deliverables',
  deadline_milestone: 'Deadlines & Milestones',
  dependency: 'Dependencies',
  budget_payment: 'Budget & Payment Statements',
  responsibility: 'Client & Team Responsibilities',
  acceptance_criteria: 'Acceptance Criteria',
  exclusion: 'Explicit Exclusions & Limitations',
  open_question: 'Open Questions & Unresolved Points',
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
  { label: string; tone: 'sage' | 'beige' | 'olive' | 'terracotta' | 'charcoal' }
> = {
  draft: { label: 'Draft', tone: 'beige' },
  planning: { label: 'Planning', tone: 'olive' },
  active: { label: 'Active', tone: 'sage' },
  on_hold: { label: 'On Hold', tone: 'terracotta' },
  paused: { label: 'Paused', tone: 'beige' },
  completed: { label: 'Completed', tone: 'sage' },
  archived: { label: 'Archived', tone: 'charcoal' },
};

export const PROJECT_PRIORITY_META: Record<
  ProjectPriority,
  { label: string; tone: 'sage' | 'beige' | 'olive' | 'terracotta' }
> = {
  low: { label: 'Low', tone: 'beige' },
  medium: { label: 'Medium', tone: 'olive' },
  high: { label: 'High', tone: 'terracotta' },
  critical: { label: 'Critical', tone: 'terracotta' },
};

export const PROJECT_TYPE_LABELS: Record<string, string> = {
  software_delivery: 'Software Delivery',
  web_platform: 'Web Platform',
  mobile_app: 'Mobile Application',
  saas_mvp: 'SaaS MVP',
  enterprise_integration: 'Enterprise Integration',
  design_system: 'Design & Product',
  consulting: 'Advisory & Discovery',
  other: 'Other',
};

export const PROJECT_MEMBER_ROLE_LABELS: Record<ProjectMemberRole, string> = {
  lead: 'Project Lead',
  editor: 'Editor',
  viewer: 'Viewer',
};

export const ALLOWED_PROJECT_STATUS_TRANSITIONS: Record<
  ProjectStatus,
  readonly ProjectStatus[]
> = {
  draft: ['planning', 'active', 'archived'],
  planning: ['draft', 'active', 'on_hold', 'archived'],
  active: ['planning', 'on_hold', 'completed', 'archived'],
  on_hold: ['planning', 'active', 'completed', 'archived'],
  paused: ['planning', 'active', 'on_hold', 'completed', 'archived'],
  completed: ['active', 'archived'],
  archived: ['draft', 'planning', 'active', 'on_hold'],
};

export function isValidProjectStatusTransition(
  current: ProjectStatus,
  next: ProjectStatus,
): boolean {
  if (current === next) return true;
  return ALLOWED_PROJECT_STATUS_TRANSITIONS[current]?.includes(next) ?? false;
}

export const MEETING_STATUS_META: Record<
  MeetingStatus,
  { label: string; tone: 'sage' | 'beige' | 'olive' | 'terracotta' }
> = {
  pending: { label: 'Pending Transcript', tone: 'beige' },
  planned: { label: 'Planned / Scheduled', tone: 'beige' },
  uploaded: { label: 'Uploaded', tone: 'olive' },
  transcribing: { label: 'Transcribing', tone: 'olive' },
  processing: { label: 'Processing', tone: 'olive' },
  completed: { label: 'Completed', tone: 'sage' },
  failed: { label: 'Failed', tone: 'terracotta' },
};

export const MEETING_SOURCE_TYPE_LABELS: Record<ProjectSourceType, string> = {
  manual_transcript: 'Manual Transcript',
  uploaded_transcript: 'Uploaded Transcript',
  document: 'Uploaded Document',
  audio_upload: 'Uploaded Audio (Prepared)',
  google_meet_planned: 'Google Meet (Planned)',
};

export const MEETING_PLATFORM_LABELS: Record<string, string> = {
  manual: 'Manual Entry',
  google_meet: 'Google Meet',
  zoom: 'Zoom',
  microsoft_teams: 'Microsoft Teams',
  in_person: 'In-Person',
  phone: 'Phone Call',
  other: 'Other',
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

export const DECISION_LIFECYCLE_META: Record<
  DecisionLifecycleStatus,
  { label: string; tone: 'sage' | 'beige' | 'olive' | 'terracotta' }
> = {
  proposed: { label: 'Proposed', tone: 'olive' },
  accepted: { label: 'Accepted', tone: 'sage' },
  rejected: { label: 'Rejected', tone: 'terracotta' },
  superseded: { label: 'Superseded', tone: 'beige' },
};

export const DELIVERABLE_STATUS_META: Record<
  DeliverableStatus,
  { label: string; tone: 'sage' | 'beige' | 'olive' | 'terracotta' }
> = {
  pending: { label: 'Pending', tone: 'beige' },
  in_progress: { label: 'In Progress', tone: 'olive' },
  completed: { label: 'Completed', tone: 'sage' },
  blocked: { label: 'Blocked', tone: 'terracotta' },
};

export const ACTION_ITEM_PRIORITY_META: Record<
  ActionItemPriority,
  { label: string; tone: 'sage' | 'beige' | 'olive' | 'terracotta' }
> = {
  low: { label: 'Low', tone: 'beige' },
  medium: { label: 'Medium', tone: 'olive' },
  high: { label: 'High', tone: 'terracotta' },
  critical: { label: 'Critical', tone: 'terracotta' },
};

export const IMPACT_CERTAINTY_META: Record<
  ImpactCertainty,
  { label: string; tone: 'sage' | 'beige' | 'olive' | 'terracotta' }
> = {
  measured: { label: 'Measured', tone: 'sage' },
  estimated: { label: 'Estimated', tone: 'olive' },
  unknown: { label: 'Unknown', tone: 'beige' },
};

export const CLARIFICATION_STATUS_META: Record<
  ClarificationStatus,
  { label: string; tone: 'sage' | 'beige' | 'olive' | 'terracotta' }
> = {
  open: { label: 'Open', tone: 'terracotta' },
  sent_to_client: { label: 'Sent to Client', tone: 'olive' },
  answered: { label: 'Answered', tone: 'beige' },
  resolved: { label: 'Resolved', tone: 'sage' },
};
