export type OrgMemberRole = 'owner' | 'admin' | 'member' | 'viewer';
export type ProjectStatus = 'active' | 'paused' | 'completed' | 'archived';

export type ProjectSourceType =
  'manual_transcript' | 'audio_upload' | 'google_meet_planned' | 'document';

export type MeetingStatus =
  'planned' | 'uploaded' | 'transcribing' | 'processing' | 'completed' | 'failed';

export type RequirementStatus =
  'confirmed' | 'unclear' | 'missing' | 'contradictory' | 'pending';

export type EvidenceAvailability = 'verified' | 'partial' | 'none';

export type ApprovalStatus = 'draft' | 'pending_review' | 'approved' | 'rejected';

export type DecisionStatus =
  'active' | 'superseded' | 'revoked' | 'pending_clarification';

export type ScopeChangeClassification =
  'added' | 'modified' | 'removed' | 'clarification' | 'contradiction' | 'pending';

export type ActionItemStatus = 'open' | 'in_progress' | 'blocked' | 'completed';

export type ClarificationStatus = 'open' | 'sent_to_client' | 'answered' | 'resolved';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      organization_members: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string;
          role: OrgMemberRole;
          created_at: string;
          updated_at: string;
        };
      };
      projects: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          client_name: string;
          description: string | null;
          status: ProjectStatus;
          active_scope_version_id: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      project_sources: {
        Row: {
          id: string;
          project_id: string;
          source_type: ProjectSourceType;
          label: string;
          external_ref: string | null;
          metadata: Record<string, unknown>;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      meetings: {
        Row: {
          id: string;
          project_id: string;
          source_id: string | null;
          title: string;
          held_at: string | null;
          status: MeetingStatus;
          transcript_storage_path: string | null;
          transcript_text: string | null;
          summary: string | null;
          participants: string[];
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      requirements: {
        Row: {
          id: string;
          project_id: string;
          source_meeting_id: string | null;
          code: string;
          title: string;
          description: string;
          category: string;
          status: RequirementStatus;
          ai_confidence: number | null;
          evidence_availability: EvidenceAvailability;
          human_review_status: ApprovalStatus;
          client_approval_status: ApprovalStatus;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      requirement_evidence: {
        Row: {
          id: string;
          requirement_id: string;
          meeting_id: string | null;
          quote: string;
          speaker: string | null;
          timestamp_label: string | null;
          source_reference: string | null;
          created_at: string;
        };
      };
      decisions: {
        Row: {
          id: string;
          project_id: string;
          meeting_id: string | null;
          title: string;
          rationale: string;
          decided_by_label: string | null;
          decided_at: string;
          status: DecisionStatus;
          supersedes_decision_id: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      deliverables: {
        Row: {
          id: string;
          project_id: string;
          requirement_id: string | null;
          title: string;
          description: string | null;
          due_date: string | null;
          approval_status: ApprovalStatus;
          created_at: string;
          updated_at: string;
        };
      };
      acceptance_criteria: {
        Row: {
          id: string;
          deliverable_id: string;
          statement: string;
          is_met: boolean;
          verified_by: string | null;
          verified_at: string | null;
          created_at: string;
          updated_at: string;
        };
      };
      action_items: {
        Row: {
          id: string;
          project_id: string;
          requirement_id: string | null;
          meeting_id: string | null;
          title: string;
          assignee_name: string | null;
          assignee_user_id: string | null;
          due_date: string | null;
          status: ActionItemStatus;
          created_at: string;
          updated_at: string;
        };
      };
      scope_versions: {
        Row: {
          id: string;
          project_id: string;
          version_number: number;
          label: string;
          is_baseline: boolean;
          approval_status: ApprovalStatus;
          snapshot_json: Record<string, unknown>;
          created_by: string | null;
          locked_at: string | null;
          created_at: string;
        };
      };
      scope_changes: {
        Row: {
          id: string;
          project_id: string;
          base_version_id: string | null;
          source_meeting_id: string | null;
          target_requirement_id: string | null;
          title: string;
          original_scope_text: string | null;
          proposed_scope_text: string;
          classification: ScopeChangeClassification;
          impact_summary: string | null;
          ai_confidence: number | null;
          review_status: ApprovalStatus;
          created_at: string;
          updated_at: string;
        };
      };
      scope_approvals: {
        Row: {
          id: string;
          project_id: string;
          scope_version_id: string | null;
          scope_change_id: string | null;
          status: ApprovalStatus;
          decided_by: string | null;
          decided_by_name: string | null;
          decision_notes: string | null;
          decided_at: string | null;
          created_at: string;
        };
      };
      clarification_questions: {
        Row: {
          id: string;
          project_id: string;
          requirement_id: string | null;
          meeting_id: string | null;
          question: string;
          context: string | null;
          answer: string | null;
          status: ClarificationStatus;
          created_at: string;
          updated_at: string;
        };
      };
    };
  };
}
