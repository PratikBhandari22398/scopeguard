export type Json =
  string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type OrgMemberRole = 'owner' | 'admin' | 'member' | 'viewer';
export type ProjectMemberRole = 'lead' | 'editor' | 'viewer';
export type ProjectStatus =
  'draft' | 'planning' | 'active' | 'on_hold' | 'paused' | 'completed' | 'archived';
export type ProjectPriority = 'low' | 'medium' | 'high' | 'critical';

export type ProjectSourceType =
  | 'manual_transcript'
  | 'uploaded_transcript'
  | 'audio_upload'
  | 'google_meet_planned'
  | 'document';

export type MeetingStatus =
  | 'pending'
  | 'planned'
  | 'uploaded'
  | 'transcribing'
  | 'processing'
  | 'completed'
  | 'failed';

export type RequirementStatus =
  'confirmed' | 'unclear' | 'missing' | 'contradictory' | 'pending';

export type RequirementExtractionStatus =
  | 'explicitly_approved'
  | 'requested'
  | 'proposed'
  | 'discussed'
  | 'unclear'
  | 'rejected'
  | 'contradictory';

export type EvidenceVerificationStatus =
  'verified_exact' | 'verified_normalized' | 'unverified_missing';

export type EvidenceRole = 'supporting' | 'conflicting' | 'context';

export type RequirementReviewAction =
  'confirm' | 'reject' | 'mark_unclear' | 'edit_description' | 'reset_pending';

export type EvidenceAvailability = 'verified' | 'partial' | 'none';
export type ApprovalStatus = 'draft' | 'pending_review' | 'approved' | 'rejected';

export type DecisionStatus =
  'active' | 'superseded' | 'revoked' | 'pending_clarification';
export type DecisionLifecycleStatus = 'proposed' | 'accepted' | 'rejected' | 'superseded';
export type DecisionHistoryAction =
  'created' | 'accepted' | 'rejected' | 'superseded' | 'edited' | 'reopened';
export type ImpactCertainty = 'measured' | 'estimated' | 'unknown';
export type DeliverableStatus = 'pending' | 'in_progress' | 'completed' | 'blocked';
export type ActionItemPriority = 'low' | 'medium' | 'high' | 'critical';

export type ScopeChangeClassification =
  'added' | 'modified' | 'removed' | 'clarification' | 'contradiction' | 'pending';

export type ActionItemStatus = 'open' | 'in_progress' | 'blocked' | 'completed';
export type ClarificationStatus = 'open' | 'sent_to_client' | 'answered' | 'resolved';
export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired';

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
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          organization_type: string | null;
          company_size: string | null;
          workspace_purpose: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          organization_type?: string | null;
          company_size?: string | null;
          workspace_purpose?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          organization_type?: string | null;
          company_size?: string | null;
          workspace_purpose?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'organizations_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      organization_invitations: {
        Row: {
          id: string;
          organization_id: string;
          email: string;
          role: OrgMemberRole;
          status: InvitationStatus;
          token_hash: string;
          invited_by: string | null;
          expires_at: string;
          accepted_by: string | null;
          accepted_at: string | null;
          revoked_at: string | null;
          last_sent_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          email: string;
          role?: OrgMemberRole;
          status?: InvitationStatus;
          token_hash: string;
          invited_by?: string | null;
          expires_at?: string;
          accepted_by?: string | null;
          accepted_at?: string | null;
          revoked_at?: string | null;
          last_sent_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          email?: string;
          role?: OrgMemberRole;
          status?: InvitationStatus;
          token_hash?: string;
          invited_by?: string | null;
          expires_at?: string;
          accepted_by?: string | null;
          accepted_at?: string | null;
          revoked_at?: string | null;
          last_sent_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'organization_invitations_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'organization_invitations_invited_by_fkey';
            columns: ['invited_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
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
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          role?: OrgMemberRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          user_id?: string;
          role?: OrgMemberRole;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'organization_members_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'organization_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      projects: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          client_name: string;
          client_contact_email: string | null;
          project_type: string;
          description: string | null;
          status: ProjectStatus;
          start_date: string | null;
          expected_deadline: string | null;
          estimated_budget: number | null;
          currency: string;
          priority: ProjectPriority;
          owner_user_id: string | null;
          goals: string | null;
          notes: string | null;
          progress_percent: number;
          active_scope_version_id: string | null;
          archived_at: string | null;
          created_by: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          client_name: string;
          client_contact_email?: string | null;
          project_type?: string;
          description?: string | null;
          status?: ProjectStatus;
          start_date?: string | null;
          expected_deadline?: string | null;
          estimated_budget?: number | null;
          currency?: string;
          priority?: ProjectPriority;
          owner_user_id?: string | null;
          goals?: string | null;
          notes?: string | null;
          progress_percent?: number;
          active_scope_version_id?: string | null;
          archived_at?: string | null;
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          name?: string;
          client_name?: string;
          client_contact_email?: string | null;
          project_type?: string;
          description?: string | null;
          status?: ProjectStatus;
          start_date?: string | null;
          expected_deadline?: string | null;
          estimated_budget?: number | null;
          currency?: string;
          priority?: ProjectPriority;
          owner_user_id?: string | null;
          goals?: string | null;
          notes?: string | null;
          progress_percent?: number;
          active_scope_version_id?: string | null;
          archived_at?: string | null;
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'projects_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'projects_active_scope_version_fkey';
            columns: ['active_scope_version_id'];
            isOneToOne: false;
            referencedRelation: 'scope_versions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'projects_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'projects_owner_user_id_fkey';
            columns: ['owner_user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      project_members: {
        Row: {
          id: string;
          project_id: string;
          user_id: string;
          role: ProjectMemberRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          user_id: string;
          role?: ProjectMemberRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          user_id?: string;
          role?: ProjectMemberRole;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'project_members_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'project_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      project_sources: {
        Row: {
          id: string;
          project_id: string;
          organization_id: string;
          meeting_id: string | null;
          source_type: ProjectSourceType;
          label: string;
          external_ref: string | null;
          storage_bucket: string;
          storage_path: string | null;
          original_filename: string | null;
          mime_type: string | null;
          file_size_bytes: number | null;
          processing_status: MeetingStatus;
          processing_error: string | null;
          extracted_text: string | null;
          metadata: Json;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          organization_id?: string;
          meeting_id?: string | null;
          source_type: ProjectSourceType;
          label: string;
          external_ref?: string | null;
          storage_bucket?: string;
          storage_path?: string | null;
          original_filename?: string | null;
          mime_type?: string | null;
          file_size_bytes?: number | null;
          processing_status?: MeetingStatus;
          processing_error?: string | null;
          extracted_text?: string | null;
          metadata?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          organization_id?: string;
          meeting_id?: string | null;
          source_type?: ProjectSourceType;
          label?: string;
          external_ref?: string | null;
          storage_bucket?: string;
          storage_path?: string | null;
          original_filename?: string | null;
          mime_type?: string | null;
          file_size_bytes?: number | null;
          processing_status?: MeetingStatus;
          processing_error?: string | null;
          extracted_text?: string | null;
          metadata?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'project_sources_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'project_sources_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'project_sources_meeting_id_fkey';
            columns: ['meeting_id'];
            isOneToOne: false;
            referencedRelation: 'meetings';
            referencedColumns: ['id'];
          },
        ];
      };
      meetings: {
        Row: {
          id: string;
          project_id: string;
          organization_id: string;
          source_id: string | null;
          title: string;
          held_at: string | null;
          meeting_date: string | null;
          duration: number | null;
          platform: string;
          description: string | null;
          source_type: ProjectSourceType;
          status: MeetingStatus;
          processing_status: MeetingStatus;
          processing_error: string | null;
          transcript_storage_path: string | null;
          original_file_path: string | null;
          transcript_text: string | null;
          parsed_segments: Json;
          transcript_metadata: Json;
          summary: string | null;
          participants: string[];
          created_by: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          organization_id?: string;
          source_id?: string | null;
          title: string;
          held_at?: string | null;
          meeting_date?: string | null;
          duration?: number | null;
          platform?: string;
          description?: string | null;
          source_type?: ProjectSourceType;
          status?: MeetingStatus;
          processing_status?: MeetingStatus;
          processing_error?: string | null;
          transcript_storage_path?: string | null;
          original_file_path?: string | null;
          transcript_text?: string | null;
          parsed_segments?: Json;
          transcript_metadata?: Json;
          summary?: string | null;
          participants?: string[];
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          organization_id?: string;
          source_id?: string | null;
          title?: string;
          held_at?: string | null;
          meeting_date?: string | null;
          duration?: number | null;
          platform?: string;
          description?: string | null;
          source_type?: ProjectSourceType;
          status?: MeetingStatus;
          processing_status?: MeetingStatus;
          processing_error?: string | null;
          transcript_storage_path?: string | null;
          original_file_path?: string | null;
          transcript_text?: string | null;
          parsed_segments?: Json;
          transcript_metadata?: Json;
          summary?: string | null;
          participants?: string[];
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'meetings_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'meetings_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'meetings_source_id_fkey';
            columns: ['source_id'];
            isOneToOne: false;
            referencedRelation: 'project_sources';
            referencedColumns: ['id'];
          },
        ];
      };
      requirements: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          source_meeting_id: string | null;
          extraction_run_id: string | null;
          code: string;
          title: string;
          description: string;
          category: string;
          status: RequirementStatus;
          extraction_status: RequirementExtractionStatus;
          ai_confidence: number | null;
          evidence_availability: EvidenceAvailability;
          human_review_status: ApprovalStatus;
          client_approval_status: ApprovalStatus;
          original_ai_title: string | null;
          original_ai_description: string | null;
          original_ai_payload: Json;
          dedupe_key: string | null;
          contradiction_summary: string | null;
          review_notes: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_by: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string;
          project_id: string;
          source_meeting_id?: string | null;
          extraction_run_id?: string | null;
          code: string;
          title: string;
          description: string;
          category?: string;
          status?: RequirementStatus;
          extraction_status?: RequirementExtractionStatus;
          ai_confidence?: number | null;
          evidence_availability?: EvidenceAvailability;
          human_review_status?: ApprovalStatus;
          client_approval_status?: ApprovalStatus;
          original_ai_title?: string | null;
          original_ai_description?: string | null;
          original_ai_payload?: Json;
          dedupe_key?: string | null;
          contradiction_summary?: string | null;
          review_notes?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          source_meeting_id?: string | null;
          extraction_run_id?: string | null;
          code?: string;
          title?: string;
          description?: string;
          category?: string;
          status?: RequirementStatus;
          extraction_status?: RequirementExtractionStatus;
          ai_confidence?: number | null;
          evidence_availability?: EvidenceAvailability;
          human_review_status?: ApprovalStatus;
          client_approval_status?: ApprovalStatus;
          original_ai_title?: string | null;
          original_ai_description?: string | null;
          original_ai_payload?: Json;
          dedupe_key?: string | null;
          contradiction_summary?: string | null;
          review_notes?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'requirements_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'requirements_source_meeting_id_fkey';
            columns: ['source_meeting_id'];
            isOneToOne: false;
            referencedRelation: 'meetings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'requirements_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      requirement_evidence: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          requirement_id: string;
          meeting_id: string | null;
          extraction_run_id: string | null;
          quote: string;
          speaker: string | null;
          timestamp_label: string | null;
          source_reference: string | null;
          segment_id: string | null;
          verification_status: EvidenceVerificationStatus;
          evidence_role: EvidenceRole;
          chunk_index: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          requirement_id: string;
          meeting_id?: string | null;
          extraction_run_id?: string | null;
          quote: string;
          speaker?: string | null;
          timestamp_label?: string | null;
          source_reference?: string | null;
          segment_id?: string | null;
          verification_status?: EvidenceVerificationStatus;
          evidence_role?: EvidenceRole;
          chunk_index?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          requirement_id?: string;
          meeting_id?: string | null;
          extraction_run_id?: string | null;
          quote?: string;
          speaker?: string | null;
          timestamp_label?: string | null;
          source_reference?: string | null;
          segment_id?: string | null;
          verification_status?: EvidenceVerificationStatus;
          evidence_role?: EvidenceRole;
          chunk_index?: number | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'requirement_evidence_requirement_id_fkey';
            columns: ['requirement_id'];
            isOneToOne: false;
            referencedRelation: 'requirements';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'requirement_evidence_meeting_id_fkey';
            columns: ['meeting_id'];
            isOneToOne: false;
            referencedRelation: 'meetings';
            referencedColumns: ['id'];
          },
        ];
      };
      ai_extraction_runs: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          meeting_id: string;
          provider: string;
          model: string;
          prompt_version: string;
          status: 'pending' | 'processing' | 'completed' | 'failed';
          input_hash: string;
          chunk_count: number;
          extracted_count: number;
          deduplicated_count: number;
          usage_metadata: Json;
          error_code: string | null;
          error_message: string | null;
          started_at: string;
          completed_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string;
          project_id: string;
          meeting_id: string;
          provider: string;
          model: string;
          prompt_version: string;
          status?: 'pending' | 'processing' | 'completed' | 'failed';
          input_hash: string;
          chunk_count?: number;
          extracted_count?: number;
          deduplicated_count?: number;
          usage_metadata?: Json;
          error_code?: string | null;
          error_message?: string | null;
          started_at?: string;
          completed_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          meeting_id?: string;
          provider?: string;
          model?: string;
          prompt_version?: string;
          status?: 'pending' | 'processing' | 'completed' | 'failed';
          input_hash?: string;
          chunk_count?: number;
          extracted_count?: number;
          deduplicated_count?: number;
          usage_metadata?: Json;
          error_code?: string | null;
          error_message?: string | null;
          started_at?: string;
          completed_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'ai_extraction_runs_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'ai_extraction_runs_meeting_id_fkey';
            columns: ['meeting_id'];
            isOneToOne: false;
            referencedRelation: 'meetings';
            referencedColumns: ['id'];
          },
        ];
      };
      requirement_reviews: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          requirement_id: string;
          reviewer_user_id: string | null;
          action: RequirementReviewAction;
          previous_human_review_status: ApprovalStatus | null;
          new_human_review_status: ApprovalStatus | null;
          previous_description: string | null;
          new_description: string | null;
          review_notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          requirement_id: string;
          reviewer_user_id?: string | null;
          action: RequirementReviewAction;
          previous_human_review_status?: ApprovalStatus | null;
          new_human_review_status?: ApprovalStatus | null;
          previous_description?: string | null;
          new_description?: string | null;
          review_notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          requirement_id?: string;
          reviewer_user_id?: string | null;
          action?: RequirementReviewAction;
          previous_human_review_status?: ApprovalStatus | null;
          new_human_review_status?: ApprovalStatus | null;
          previous_description?: string | null;
          new_description?: string | null;
          review_notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'requirement_reviews_requirement_id_fkey';
            columns: ['requirement_id'];
            isOneToOne: false;
            referencedRelation: 'requirements';
            referencedColumns: ['id'];
          },
        ];
      };
      decisions: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          meeting_id: string | null;
          requirement_id: string | null;
          title: string;
          rationale: string;
          decided_by_label: string | null;
          decided_at: string;
          status: DecisionStatus;
          lifecycle_status: DecisionLifecycleStatus;
          owner_user_id: string | null;
          evidence_quote: string | null;
          speaker: string | null;
          timestamp_label: string | null;
          extraction_run_id: string | null;
          ai_confidence: number | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          review_notes: string | null;
          created_by: string | null;
          supersedes_decision_id: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          meeting_id?: string | null;
          requirement_id?: string | null;
          title: string;
          rationale: string;
          decided_by_label?: string | null;
          decided_at?: string;
          status?: DecisionStatus;
          lifecycle_status?: DecisionLifecycleStatus;
          owner_user_id?: string | null;
          evidence_quote?: string | null;
          speaker?: string | null;
          timestamp_label?: string | null;
          extraction_run_id?: string | null;
          ai_confidence?: number | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          review_notes?: string | null;
          created_by?: string | null;
          supersedes_decision_id?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          meeting_id?: string | null;
          requirement_id?: string | null;
          title?: string;
          rationale?: string;
          decided_by_label?: string | null;
          decided_at?: string;
          status?: DecisionStatus;
          lifecycle_status?: DecisionLifecycleStatus;
          owner_user_id?: string | null;
          evidence_quote?: string | null;
          speaker?: string | null;
          timestamp_label?: string | null;
          extraction_run_id?: string | null;
          ai_confidence?: number | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          review_notes?: string | null;
          created_by?: string | null;
          supersedes_decision_id?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'decisions_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'decisions_meeting_id_fkey';
            columns: ['meeting_id'];
            isOneToOne: false;
            referencedRelation: 'meetings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'decisions_supersedes_decision_id_fkey';
            columns: ['supersedes_decision_id'];
            isOneToOne: false;
            referencedRelation: 'decisions';
            referencedColumns: ['id'];
          },
        ];
      };
      decision_history: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          decision_id: string;
          actor_user_id: string | null;
          action: DecisionHistoryAction;
          previous_status: string | null;
          new_status: string;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          decision_id: string;
          actor_user_id?: string | null;
          action: DecisionHistoryAction;
          previous_status?: string | null;
          new_status: string;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          decision_id?: string;
          actor_user_id?: string | null;
          action?: DecisionHistoryAction;
          previous_status?: string | null;
          new_status?: string;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'decision_history_decision_id_fkey';
            columns: ['decision_id'];
            isOneToOne: false;
            referencedRelation: 'decisions';
            referencedColumns: ['id'];
          },
        ];
      };
      deliverables: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          requirement_id: string | null;
          title: string;
          description: string | null;
          due_date: string | null;
          approval_status: ApprovalStatus;
          status: DeliverableStatus;
          owner_user_id: string | null;
          owner_name: string | null;
          progress_percent: number;
          created_by: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          requirement_id?: string | null;
          title: string;
          description?: string | null;
          due_date?: string | null;
          approval_status?: ApprovalStatus;
          status?: DeliverableStatus;
          owner_user_id?: string | null;
          owner_name?: string | null;
          progress_percent?: number;
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          requirement_id?: string | null;
          title?: string;
          description?: string | null;
          due_date?: string | null;
          approval_status?: ApprovalStatus;
          status?: DeliverableStatus;
          owner_user_id?: string | null;
          owner_name?: string | null;
          progress_percent?: number;
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'deliverables_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'deliverables_requirement_id_fkey';
            columns: ['requirement_id'];
            isOneToOne: false;
            referencedRelation: 'requirements';
            referencedColumns: ['id'];
          },
        ];
      };
      acceptance_criteria: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          deliverable_id: string;
          statement: string;
          is_met: boolean;
          verified_by: string | null;
          verified_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          deliverable_id: string;
          statement: string;
          is_met?: boolean;
          verified_by?: string | null;
          verified_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          deliverable_id?: string;
          statement?: string;
          is_met?: boolean;
          verified_by?: string | null;
          verified_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'acceptance_criteria_deliverable_id_fkey';
            columns: ['deliverable_id'];
            isOneToOne: false;
            referencedRelation: 'deliverables';
            referencedColumns: ['id'];
          },
        ];
      };
      action_items: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          requirement_id: string | null;
          meeting_id: string | null;
          decision_id: string | null;
          title: string;
          description: string | null;
          priority: ActionItemPriority;
          assignee_name: string | null;
          assignee_user_id: string | null;
          due_date: string | null;
          status: ActionItemStatus;
          source_quote: string | null;
          speaker: string | null;
          timestamp_label: string | null;
          extraction_run_id: string | null;
          created_by: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          requirement_id?: string | null;
          meeting_id?: string | null;
          decision_id?: string | null;
          title: string;
          description?: string | null;
          priority?: ActionItemPriority;
          assignee_name?: string | null;
          assignee_user_id?: string | null;
          due_date?: string | null;
          status?: ActionItemStatus;
          source_quote?: string | null;
          speaker?: string | null;
          timestamp_label?: string | null;
          extraction_run_id?: string | null;
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          requirement_id?: string | null;
          meeting_id?: string | null;
          decision_id?: string | null;
          title?: string;
          description?: string | null;
          priority?: ActionItemPriority;
          assignee_name?: string | null;
          assignee_user_id?: string | null;
          due_date?: string | null;
          status?: ActionItemStatus;
          source_quote?: string | null;
          speaker?: string | null;
          timestamp_label?: string | null;
          extraction_run_id?: string | null;
          created_by?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'action_items_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'action_items_requirement_id_fkey';
            columns: ['requirement_id'];
            isOneToOne: false;
            referencedRelation: 'requirements';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'action_items_meeting_id_fkey';
            columns: ['meeting_id'];
            isOneToOne: false;
            referencedRelation: 'meetings';
            referencedColumns: ['id'];
          },
        ];
      };
      scope_versions: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          version_number: number;
          label: string;
          is_baseline: boolean;
          approval_status: ApprovalStatus;
          snapshot_json: Json;
          created_by: string | null;
          locked_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          version_number: number;
          label: string;
          is_baseline?: boolean;
          approval_status?: ApprovalStatus;
          snapshot_json: Json;
          created_by?: string | null;
          locked_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          version_number?: number;
          label?: string;
          is_baseline?: boolean;
          approval_status?: ApprovalStatus;
          snapshot_json?: Json;
          created_by?: string | null;
          locked_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'scope_versions_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      scope_changes: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          base_version_id: string | null;
          source_meeting_id: string | null;
          target_requirement_id: string | null;
          decision_id: string | null;
          title: string;
          original_scope_text: string | null;
          proposed_scope_text: string;
          classification: ScopeChangeClassification;
          impact_summary: string | null;
          explanation: string | null;
          evidence_quotes: Json;
          effort_impact: string | null;
          timeline_impact: string | null;
          cost_impact: string | null;
          dependency_impact: string | null;
          impact_certainty: ImpactCertainty;
          contradiction_details: string | null;
          ai_confidence: number | null;
          review_status: ApprovalStatus;
          reviewed_by: string | null;
          reviewed_at: string | null;
          review_notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          base_version_id?: string | null;
          source_meeting_id?: string | null;
          target_requirement_id?: string | null;
          decision_id?: string | null;
          title: string;
          original_scope_text?: string | null;
          proposed_scope_text: string;
          classification?: ScopeChangeClassification;
          impact_summary?: string | null;
          explanation?: string | null;
          evidence_quotes?: Json;
          effort_impact?: string | null;
          timeline_impact?: string | null;
          cost_impact?: string | null;
          dependency_impact?: string | null;
          impact_certainty?: ImpactCertainty;
          contradiction_details?: string | null;
          ai_confidence?: number | null;
          review_status?: ApprovalStatus;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          review_notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          base_version_id?: string | null;
          source_meeting_id?: string | null;
          target_requirement_id?: string | null;
          decision_id?: string | null;
          title?: string;
          original_scope_text?: string | null;
          proposed_scope_text?: string;
          classification?: ScopeChangeClassification;
          impact_summary?: string | null;
          explanation?: string | null;
          evidence_quotes?: Json;
          effort_impact?: string | null;
          timeline_impact?: string | null;
          cost_impact?: string | null;
          dependency_impact?: string | null;
          impact_certainty?: ImpactCertainty;
          contradiction_details?: string | null;
          ai_confidence?: number | null;
          review_status?: ApprovalStatus;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          review_notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'scope_changes_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'scope_changes_base_version_id_fkey';
            columns: ['base_version_id'];
            isOneToOne: false;
            referencedRelation: 'scope_versions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'scope_changes_source_meeting_id_fkey';
            columns: ['source_meeting_id'];
            isOneToOne: false;
            referencedRelation: 'meetings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'scope_changes_target_requirement_id_fkey';
            columns: ['target_requirement_id'];
            isOneToOne: false;
            referencedRelation: 'requirements';
            referencedColumns: ['id'];
          },
        ];
      };
      scope_approvals: {
        Row: {
          id: string;
          organization_id: string;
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
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          scope_version_id?: string | null;
          scope_change_id?: string | null;
          status?: ApprovalStatus;
          decided_by?: string | null;
          decided_by_name?: string | null;
          decision_notes?: string | null;
          decided_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          scope_version_id?: string | null;
          scope_change_id?: string | null;
          status?: ApprovalStatus;
          decided_by?: string | null;
          decided_by_name?: string | null;
          decision_notes?: string | null;
          decided_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'scope_approvals_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'scope_approvals_scope_version_id_fkey';
            columns: ['scope_version_id'];
            isOneToOne: false;
            referencedRelation: 'scope_versions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'scope_approvals_scope_change_id_fkey';
            columns: ['scope_change_id'];
            isOneToOne: false;
            referencedRelation: 'scope_changes';
            referencedColumns: ['id'];
          },
        ];
      };
      clarification_questions: {
        Row: {
          id: string;
          organization_id: string;
          project_id: string;
          requirement_id: string | null;
          meeting_id: string | null;
          question: string;
          context: string | null;
          answer: string | null;
          status: ClarificationStatus;
          asked_by: string | null;
          answered_by: string | null;
          answered_at: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          project_id: string;
          requirement_id?: string | null;
          meeting_id?: string | null;
          question: string;
          context?: string | null;
          answer?: string | null;
          status?: ClarificationStatus;
          asked_by?: string | null;
          answered_by?: string | null;
          answered_at?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          organization_id?: string;
          project_id?: string;
          requirement_id?: string | null;
          meeting_id?: string | null;
          question?: string;
          context?: string | null;
          answer?: string | null;
          status?: ClarificationStatus;
          asked_by?: string | null;
          answered_by?: string | null;
          answered_at?: string | null;
          deleted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'clarification_questions_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'clarification_questions_requirement_id_fkey';
            columns: ['requirement_id'];
            isOneToOne: false;
            referencedRelation: 'requirements';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'clarification_questions_meeting_id_fkey';
            columns: ['meeting_id'];
            isOneToOne: false;
            referencedRelation: 'meetings';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_org_member: {
        Args: { target_org_id: string };
        Returns: boolean;
      };
      is_project_member: {
        Args: { target_project_id: string };
        Returns: boolean;
      };
      has_org_role: {
        Args: { target_org_id: string; allowed_roles: OrgMemberRole[] };
        Returns: boolean;
      };
      can_write_project: {
        Args: { target_project_id: string };
        Returns: boolean;
      };
      can_admin_project: {
        Args: { target_project_id: string };
        Returns: boolean;
      };
      is_user_in_project_org: {
        Args: { target_project_id: string; target_user_id: string };
        Returns: boolean;
      };
      create_organization_with_owner: {
        Args: {
          org_name: string;
          org_slug: string;
          org_type?: string | null;
          org_size?: string | null;
          org_purpose?: string | null;
        };
        Returns: Database['public']['Tables']['organizations']['Row'];
      };
      accept_organization_invitation: {
        Args: { raw_token_hash: string };
        Returns: Database['public']['Tables']['organization_invitations']['Row'];
      };
      lock_scope_version_with_approval: {
        Args: {
          target_project_id: string;
          version_label: string;
          snapshot: Json;
          approval_notes?: string | null;
        };
        Returns: Database['public']['Tables']['scope_versions']['Row'];
      };
      review_scope_change_tx: {
        Args: {
          target_change_id: string;
          next_review_status: ApprovalStatus;
          next_notes?: string | null;
        };
        Returns: Database['public']['Tables']['scope_changes']['Row'];
      };
    };
    Enums: {
      org_member_role: OrgMemberRole;
      project_member_role: ProjectMemberRole;
      project_priority: ProjectPriority;
      project_status: ProjectStatus;
      project_source_type: ProjectSourceType;
      meeting_status: MeetingStatus;
      requirement_status: RequirementStatus;
      requirement_extraction_status: RequirementExtractionStatus;
      evidence_availability: EvidenceAvailability;
      approval_status: ApprovalStatus;
      decision_status: DecisionStatus;
      scope_change_classification: ScopeChangeClassification;
      action_item_status: ActionItemStatus;
      clarification_status: ClarificationStatus;
      invitation_status: InvitationStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}

export type DbTableName = keyof Database['public']['Tables'];
export type DbRow<T extends DbTableName> = Database['public']['Tables'][T]['Row'];
export type DbInsert<T extends DbTableName> = Database['public']['Tables'][T]['Insert'];
export type DbUpdate<T extends DbTableName> = Database['public']['Tables'][T]['Update'];
