# Database Overview (Supabase + PostgreSQL)

Migration files:

1. `supabase/migrations/20261206000001_initial_schema.sql`
2. `supabase/migrations/20261206000002_multi_tenant_rbac_and_project_access.sql`
3. `supabase/migrations/20261206000003_org_onboarding_and_invitations.sql`
4. `supabase/migrations/20261206000004_core_project_management.sql`
5. `supabase/migrations/20261206000005_meeting_management_and_transcript_ingestion.sql`
6. `supabase/migrations/20261206000006_ai_requirement_extraction.sql`

## Design Foundations

- **17 Core Entities**: `profiles`, `organizations`, `organization_members`, `projects`, `project_members`, `project_sources`, `meetings`, `requirements`, `requirement_evidence`, `decisions`, `deliverables`, `acceptance_criteria`, `action_items`, `scope_versions`, `scope_changes`, `scope_approvals`, and `clarification_questions`.
- **UUID Primary Keys**: Generated with `gen_random_uuid()`.
- **Audit Timestamps**: `created_at` and `updated_at` managed via `public.set_updated_at()` trigger.
- **Soft Deletion**: `deleted_at` added where justified (`projects`, `meetings`, `requirements`, `deliverables`, `action_items`) while preserving immutable history.
- **Immutable Approved Baselines**: `public.prevent_locked_scope_version_mutation()` blocks `UPDATE` or `DELETE` on any `scope_versions` row once `locked_at` is populated.
- **Multi-Tenant Role-Based RLS**: Enabled on all 17 tables using `is_org_member()`, `is_project_member()`, `has_org_role()`, `can_write_project()`, `can_admin_project()`, and `RESTRICTIVE` write/identity guards so `viewer` members cannot mutate data and client-supplied `created_by`/`decided_by` fields cannot be spoofed.
- **Auth & Bootstrap Functions**: `handle_new_user()` trigger syncs `auth.users` into `public.profiles`, and `create_organization_with_owner(org_name, org_slug)` safely creates an organization with `owner` membership.

## Pending Step 3 Decisions

- Private Supabase Storage bucket creation and RLS policies for meeting transcript/audio uploads.
