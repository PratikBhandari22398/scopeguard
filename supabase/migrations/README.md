# Supabase Migrations

This directory holds ordered, non-destructive PostgreSQL schema migrations for ScopeGuard.

## Ordered Migration Files

1. `20261206000001_initial_schema.sql`: Initial 16-table schema foundation, enums, indexes, immutability trigger on locked `scope_versions`, and baseline organization/project membership RLS policies.
2. `20261206000002_multi_tenant_rbac_and_project_access.sql`: Adds `project_members` for project-level access control, soft-delete columns (`deleted_at`) on mutable entities, `active_scope_version_id` ownership validation, `auth.users` -> `profiles` sync trigger, `create_organization_with_owner` RPC, and `RESTRICTIVE` role-respecting RLS guards preventing `viewer` mutations or spoofed `created_by`/`decided_by` fields.
3. `20261206000003_org_onboarding_and_invitations.sql`: Adds organization onboarding metadata (`organization_type`, `company_size`, `workspace_purpose`), same-organization `profiles` visibility, `organization_invitations` table with hashed tokens/expiry/admin RLS, and `accept_organization_invitation` RPC.
4. `20261206000004_core_project_management.sql`: Extends `project_status` (`draft`, `planning`, `on_hold`), adds `project_priority` enum and rich project metadata columns (`client_contact_email`, `project_type`, `start_date`, `expected_deadline`, `estimated_budget`, `currency`, `priority`, `owner_user_id`, `goals`, `notes`, `progress_percent`, `archived_at`), updates `can_admin_project()` + initial lead trigger, and adds safe admin-only `projects` delete RLS policy.
5. `20261206000005_meeting_management_and_transcript_ingestion.sql`: Extends `project_source_type` (`uploaded_transcript`) and `meeting_status` (`pending`), adds Step 5 metadata/processing fields to `meetings` and `project_sources`, adds consistency triggers & org isolation guards, and configures the private `meeting-sources` Supabase Storage bucket with scoped RLS policies.
6. `20261206000006_ai_requirement_extraction.sql`: Adds `requirement_extraction_status` enum, `ai_extraction_runs` tracking table, `requirement_reviews` immutable audit history table, extends `requirements` & `requirement_evidence` with organization/extraction snapshots, deduplication indexes, and strict RLS/scope triggers.

## How to Apply in Supabase SQL Editor

Because remote database credentials/CLI linking are not active in this local workspace, execute these files manually in order inside the Supabase Dashboard SQL Editor for project `wcgfcrjbsjnzyntcwslh`:

1. Open **SQL Editor** in your Supabase project (`https://supabase.com/dashboard/project/wcgfcrjbsjnzyntcwslh`).
2. Paste and run `supabase/migrations/20261206000001_initial_schema.sql`.
3. Paste and run `supabase/migrations/20261206000002_multi_tenant_rbac_and_project_access.sql`.
4. Paste and run `supabase/migrations/20261206000003_org_onboarding_and_invitations.sql`.
5. Paste and run `supabase/migrations/20261206000004_core_project_management.sql`.
6. Paste and run `supabase/migrations/20261206000005_meeting_management_and_transcript_ingestion.sql`.
7. Paste and run `supabase/migrations/20261206000006_ai_requirement_extraction.sql`.
8. Verify all tables appear under **Table Editor** with RLS enabled and the private `meeting-sources` bucket appears under **Storage**.
