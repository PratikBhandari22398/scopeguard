-- ==============================================================================
-- ScopeGuard Initial PostgreSQL Schema Foundation (Phase 1)
-- ==============================================================================
-- Entities covered (16):
--   1. profiles
--   2. organizations
--   3. organization_members
--   4. projects
--   5. project_sources
--   6. meetings
--   7. requirements
--   8. requirement_evidence
--   9. decisions
--  10. deliverables
--  11. acceptance_criteria
--  12. action_items
--  13. scope_versions
--  14. scope_changes
--  15. scope_approvals
--  16. clarification_questions
--
-- Design Notes:
-- - UUID primary keys throughout via gen_random_uuid().
-- - Immutable approved scope_versions enforced via trigger.
-- - Row Level Security (RLS) enabled on every domain table.
-- - Pending policy refinements (project-specific overrides, client external
--   reviewer portal tokens) are documented in docs/database/database-overview.md.
-- ==============================================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------------------
-- Enums
-- ------------------------------------------------------------------------------
create type public.org_member_role as enum ('owner', 'admin', 'member', 'viewer');

create type public.project_status as enum ('active', 'paused', 'completed', 'archived');

create type public.project_source_type as enum (
  'manual_transcript',
  'audio_upload',
  'google_meet_planned',
  'document'
);

create type public.meeting_status as enum (
  'planned',
  'uploaded',
  'transcribing',
  'processing',
  'completed',
  'failed'
);

create type public.requirement_status as enum (
  'confirmed',
  'unclear',
  'missing',
  'contradictory',
  'pending'
);

create type public.evidence_availability as enum ('verified', 'partial', 'none');

create type public.approval_status as enum (
  'draft',
  'pending_review',
  'approved',
  'rejected'
);

create type public.decision_status as enum (
  'active',
  'superseded',
  'revoked',
  'pending_clarification'
);

create type public.scope_change_classification as enum (
  'added',
  'modified',
  'removed',
  'clarification',
  'contradiction',
  'pending'
);

create type public.action_item_status as enum (
  'open',
  'in_progress',
  'blocked',
  'completed'
);

create type public.clarification_status as enum (
  'open',
  'sent_to_client',
  'answered',
  'resolved'
);

-- ------------------------------------------------------------------------------
-- Shared Trigger Functions
-- ------------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.prevent_locked_scope_version_mutation()
returns trigger
language plpgsql
as $$
begin
  if old.locked_at is not null then
    raise exception 'Immutable scope_version % cannot be modified once locked', old.id;
  end if;
  return new;
end;
$$;

-- ------------------------------------------------------------------------------
-- 1. profiles
-- ------------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 2. organizations
-- ------------------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 3. organization_members
-- ------------------------------------------------------------------------------
create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.org_member_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

-- ------------------------------------------------------------------------------
-- 4. projects
-- ------------------------------------------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  client_name text not null,
  description text,
  status public.project_status not null default 'active',
  active_scope_version_id uuid,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 5. project_sources
-- ------------------------------------------------------------------------------
create table public.project_sources (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  source_type public.project_source_type not null,
  label text not null,
  external_ref text,
  metadata jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 6. meetings
-- ------------------------------------------------------------------------------
create table public.meetings (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  source_id uuid references public.project_sources (id) on delete set null,
  title text not null,
  held_at timestamptz,
  status public.meeting_status not null default 'uploaded',
  transcript_storage_path text,
  transcript_text text,
  summary text,
  participants text[] not null default '{}',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 7. requirements
-- ------------------------------------------------------------------------------
create table public.requirements (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  source_meeting_id uuid references public.meetings (id) on delete set null,
  code text not null,
  title text not null,
  description text not null,
  category text not null default 'functional',
  status public.requirement_status not null default 'pending',
  ai_confidence numeric(4, 3) check (ai_confidence is null or (ai_confidence >= 0 and ai_confidence <= 1)),
  evidence_availability public.evidence_availability not null default 'none',
  human_review_status public.approval_status not null default 'draft',
  client_approval_status public.approval_status not null default 'draft',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, code)
);

-- ------------------------------------------------------------------------------
-- 8. requirement_evidence
-- ------------------------------------------------------------------------------
create table public.requirement_evidence (
  id uuid primary key default gen_random_uuid(),
  requirement_id uuid not null references public.requirements (id) on delete cascade,
  meeting_id uuid references public.meetings (id) on delete set null,
  quote text not null,
  speaker text,
  timestamp_label text,
  source_reference text,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 9. decisions
-- ------------------------------------------------------------------------------
create table public.decisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  meeting_id uuid references public.meetings (id) on delete set null,
  title text not null,
  rationale text not null,
  decided_by_label text,
  decided_at timestamptz not null default now(),
  status public.decision_status not null default 'active',
  supersedes_decision_id uuid references public.decisions (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 10. deliverables
-- ------------------------------------------------------------------------------
create table public.deliverables (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  requirement_id uuid references public.requirements (id) on delete set null,
  title text not null,
  description text,
  due_date date,
  approval_status public.approval_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 11. acceptance_criteria
-- ------------------------------------------------------------------------------
create table public.acceptance_criteria (
  id uuid primary key default gen_random_uuid(),
  deliverable_id uuid not null references public.deliverables (id) on delete cascade,
  statement text not null,
  is_met boolean not null default false,
  verified_by uuid references public.profiles (id) on delete set null,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 12. action_items
-- ------------------------------------------------------------------------------
create table public.action_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  requirement_id uuid references public.requirements (id) on delete set null,
  meeting_id uuid references public.meetings (id) on delete set null,
  title text not null,
  assignee_name text,
  assignee_user_id uuid references public.profiles (id) on delete set null,
  due_date date,
  status public.action_item_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 13. scope_versions (immutable once locked_at is set)
-- ------------------------------------------------------------------------------
create table public.scope_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  version_number integer not null check (version_number > 0),
  label text not null,
  is_baseline boolean not null default false,
  approval_status public.approval_status not null default 'draft',
  snapshot_json jsonb not null,
  created_by uuid references public.profiles (id) on delete set null,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (project_id, version_number)
);

alter table public.projects
  add constraint projects_active_scope_version_fkey
  foreign key (active_scope_version_id)
  references public.scope_versions (id)
  on delete set null;

-- ------------------------------------------------------------------------------
-- 14. scope_changes
-- ------------------------------------------------------------------------------
create table public.scope_changes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  base_version_id uuid references public.scope_versions (id) on delete set null,
  source_meeting_id uuid references public.meetings (id) on delete set null,
  target_requirement_id uuid references public.requirements (id) on delete set null,
  title text not null,
  original_scope_text text,
  proposed_scope_text text not null,
  classification public.scope_change_classification not null default 'pending',
  impact_summary text,
  ai_confidence numeric(4, 3) check (ai_confidence is null or (ai_confidence >= 0 and ai_confidence <= 1)),
  review_status public.approval_status not null default 'pending_review',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- 15. scope_approvals
-- ------------------------------------------------------------------------------
create table public.scope_approvals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  scope_version_id uuid references public.scope_versions (id) on delete set null,
  scope_change_id uuid references public.scope_changes (id) on delete set null,
  status public.approval_status not null default 'pending_review',
  decided_by uuid references public.profiles (id) on delete set null,
  decided_by_name text,
  decision_notes text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  constraint scope_approval_target_check check (
    scope_version_id is not null or scope_change_id is not null
  )
);

-- ------------------------------------------------------------------------------
-- 16. clarification_questions
-- ------------------------------------------------------------------------------
create table public.clarification_questions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  requirement_id uuid references public.requirements (id) on delete set null,
  meeting_id uuid references public.meetings (id) on delete set null,
  question text not null,
  context text,
  answer text,
  status public.clarification_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------------------
-- Indexes
-- ------------------------------------------------------------------------------
create index idx_org_members_user on public.organization_members (user_id);
create index idx_org_members_org on public.organization_members (organization_id);
create index idx_projects_org on public.projects (organization_id);
create index idx_projects_status on public.projects (status);
create index idx_project_sources_project on public.project_sources (project_id);
create index idx_meetings_project on public.meetings (project_id);
create index idx_meetings_status on public.meetings (status);
create index idx_requirements_project on public.requirements (project_id);
create index idx_requirements_status on public.requirements (status);
create index idx_req_evidence_requirement on public.requirement_evidence (requirement_id);
create index idx_decisions_project_decided_at on public.decisions (project_id, decided_at desc);
create index idx_deliverables_project on public.deliverables (project_id);
create index idx_acceptance_criteria_deliverable on public.acceptance_criteria (deliverable_id);
create index idx_action_items_project_status on public.action_items (project_id, status);
create index idx_scope_versions_project on public.scope_versions (project_id, version_number desc);
create index idx_scope_changes_project_class on public.scope_changes (project_id, classification);
create index idx_scope_approvals_project on public.scope_approvals (project_id);
create index idx_clarifications_project_status on public.clarification_questions (project_id, status);

-- ------------------------------------------------------------------------------
-- Triggers
-- ------------------------------------------------------------------------------
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger trg_organizations_updated_at before update on public.organizations
  for each row execute function public.set_updated_at();

create trigger trg_org_members_updated_at before update on public.organization_members
  for each row execute function public.set_updated_at();

create trigger trg_projects_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

create trigger trg_project_sources_updated_at before update on public.project_sources
  for each row execute function public.set_updated_at();

create trigger trg_meetings_updated_at before update on public.meetings
  for each row execute function public.set_updated_at();

create trigger trg_requirements_updated_at before update on public.requirements
  for each row execute function public.set_updated_at();

create trigger trg_decisions_updated_at before update on public.decisions
  for each row execute function public.set_updated_at();

create trigger trg_deliverables_updated_at before update on public.deliverables
  for each row execute function public.set_updated_at();

create trigger trg_acceptance_criteria_updated_at before update on public.acceptance_criteria
  for each row execute function public.set_updated_at();

create trigger trg_action_items_updated_at before update on public.action_items
  for each row execute function public.set_updated_at();

create trigger trg_scope_changes_updated_at before update on public.scope_changes
  for each row execute function public.set_updated_at();

create trigger trg_clarifications_updated_at before update on public.clarification_questions
  for each row execute function public.set_updated_at();

create trigger trg_scope_versions_immutable
  before update or delete on public.scope_versions
  for each row execute function public.prevent_locked_scope_version_mutation();

-- ------------------------------------------------------------------------------
-- Row Level Security (RLS) Helpers & Baseline Policies
-- ------------------------------------------------------------------------------
create or replace function public.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = target_org_id
      and m.user_id = auth.uid()
  );
$$;

create or replace function public.is_project_member(target_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.projects p
    join public.organization_members m on m.organization_id = p.organization_id
    where p.id = target_project_id
      and m.user_id = auth.uid()
  );
$$;

-- Enable RLS on all 16 tables
alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.projects enable row level security;
alter table public.project_sources enable row level security;
alter table public.meetings enable row level security;
alter table public.requirements enable row level security;
alter table public.requirement_evidence enable row level security;
alter table public.decisions enable row level security;
alter table public.deliverables enable row level security;
alter table public.acceptance_criteria enable row level security;
alter table public.action_items enable row level security;
alter table public.scope_versions enable row level security;
alter table public.scope_changes enable row level security;
alter table public.scope_approvals enable row level security;
alter table public.clarification_questions enable row level security;

-- Profiles: users can view and update only their own profile
create policy profiles_select_own on public.profiles
  for select using (id = auth.uid());

create policy profiles_update_own on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

-- Organizations & members: scoped to membership
create policy organizations_select_member on public.organizations
  for select using (public.is_org_member(id));

create policy org_members_select_member on public.organization_members
  for select using (public.is_org_member(organization_id));

-- Projects: scoped to organization membership
create policy projects_select_member on public.projects
  for select using (public.is_org_member(organization_id));

create policy projects_insert_member on public.projects
  for insert with check (public.is_org_member(organization_id));

create policy projects_update_member on public.projects
  for update using (public.is_org_member(organization_id))
  with check (public.is_org_member(organization_id));

-- Project-scoped tables: read/write restricted to project organization members.
-- NOTE: Granular role checks (viewer read-only vs member/admin write, and
-- project_members overrides) are tracked as Phase 2 pending migration items.
create policy project_sources_member on public.project_sources
  for all using (public.is_project_member(project_id))
  with check (public.is_project_member(project_id));

create policy meetings_member on public.meetings
  for all using (public.is_project_member(project_id))
  with check (public.is_project_member(project_id));

create policy requirements_member on public.requirements
  for all using (public.is_project_member(project_id))
  with check (public.is_project_member(project_id));

create policy requirement_evidence_member on public.requirement_evidence
  for all using (
    exists (
      select 1 from public.requirements r
      where r.id = requirement_id
        and public.is_project_member(r.project_id)
    )
  )
  with check (
    exists (
      select 1 from public.requirements r
      where r.id = requirement_id
        and public.is_project_member(r.project_id)
    )
  );

create policy decisions_member on public.decisions
  for all using (public.is_project_member(project_id))
  with check (public.is_project_member(project_id));

create policy deliverables_member on public.deliverables
  for all using (public.is_project_member(project_id))
  with check (public.is_project_member(project_id));

create policy acceptance_criteria_member on public.acceptance_criteria
  for all using (
    exists (
      select 1 from public.deliverables d
      where d.id = deliverable_id
        and public.is_project_member(d.project_id)
    )
  )
  with check (
    exists (
      select 1 from public.deliverables d
      where d.id = deliverable_id
        and public.is_project_member(d.project_id)
    )
  );

create policy action_items_member on public.action_items
  for all using (public.is_project_member(project_id))
  with check (public.is_project_member(project_id));

create policy scope_versions_select_insert_member on public.scope_versions
  for select using (public.is_project_member(project_id));

create policy scope_versions_insert_member on public.scope_versions
  for insert with check (public.is_project_member(project_id));

create policy scope_changes_member on public.scope_changes
  for all using (public.is_project_member(project_id))
  with check (public.is_project_member(project_id));

create policy scope_approvals_select_insert_member on public.scope_approvals
  for select using (public.is_project_member(project_id));

create policy scope_approvals_insert_member on public.scope_approvals
  for insert with check (public.is_project_member(project_id));

create policy clarification_questions_member on public.clarification_questions
  for all using (public.is_project_member(project_id))
  with check (public.is_project_member(project_id));
