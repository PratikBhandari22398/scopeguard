# Database Overview (Supabase + PostgreSQL)

Migration file: `supabase/migrations/20261206000001_initial_schema.sql`

## Design Foundations

- **16 Core Entities**: `profiles`, `organizations`, `organization_members`, `projects`, `project_sources`, `meetings`, `requirements`, `requirement_evidence`, `decisions`, `deliverables`, `acceptance_criteria`, `action_items`, `scope_versions`, `scope_changes`, `scope_approvals`, and `clarification_questions`.
- **UUID Primary Keys**: Generated with `gen_random_uuid()`.
- **Audit Timestamps**: `created_at` and `updated_at` managed via `public.set_updated_at()` trigger.
- **Immutable Approved Baselines**: `public.prevent_locked_scope_version_mutation()` blocks `UPDATE` or `DELETE` on any `scope_versions` row once `locked_at` is populated.
- **Row Level Security (RLS)**: Enabled on all 16 tables using `is_org_member()` and `is_project_member()` security-definer helpers.

## Pending Phase 2 Decisions

1. Auth signup trigger (`auth.users` -> `public.profiles`) and first-organization onboarding policy.
2. Fine-grained RBAC differentiation inside RLS (`viewer` read-only vs. `member`/`admin`/`owner` mutations).
3. Private Supabase Storage bucket RLS policies for meeting transcript and audio files.
