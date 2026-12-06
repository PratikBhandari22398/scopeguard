-- ==============================================================================
-- ScopeGuard Step 6 Migration: Gemini AI Requirement Extraction & Verbatim Evidence
-- ==============================================================================
-- Non-destructive additive migration layered atop 000001–000005.
-- Preserves existing requirements and requirement_evidence tables and RLS guards.
--
-- Covers:
--   1. requirement_extraction_status enum ('explicitly_approved', 'requested',
--      'proposed', 'discussed', 'unclear', 'rejected', 'contradictory')
--   2. public.ai_extraction_runs table for extraction tracking, idempotency, usage & errors
--   3. Additive Step 6 columns on public.requirements & public.requirement_evidence
--   4. Immutable public.requirement_reviews audit trail table
--   5. Organization/project/meeting scope integrity triggers & RLS policies
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Create requirement_extraction_status enum if missing
-- ------------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'requirement_extraction_status'
      and n.nspname = 'public'
  ) then
    create type public.requirement_extraction_status as enum (
      'explicitly_approved',
      'requested',
      'proposed',
      'discussed',
      'unclear',
      'rejected',
      'contradictory'
    );
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 2. ai_extraction_runs table
-- ------------------------------------------------------------------------------
create table if not exists public.ai_extraction_runs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  meeting_id uuid not null references public.meetings (id) on delete cascade,
  provider text not null,
  model text not null,
  prompt_version text not null,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'completed', 'failed')),
  input_hash text not null,
  chunk_count integer not null default 1 check (chunk_count >= 1),
  extracted_count integer not null default 0 check (extracted_count >= 0),
  deduplicated_count integer not null default 0 check (deduplicated_count >= 0),
  usage_metadata jsonb not null default '{}'::jsonb,
  error_code text,
  error_message text,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ai_extraction_runs_org_project
  on public.ai_extraction_runs (organization_id, project_id, created_at desc);

create index if not exists idx_ai_extraction_runs_meeting_hash
  on public.ai_extraction_runs (meeting_id, input_hash, status);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_ai_extraction_runs_updated_at'
  ) then
    create trigger trg_ai_extraction_runs_updated_at
      before update on public.ai_extraction_runs
      for each row execute function public.set_updated_at();
  end if;
end $$;

create or replace function public.sync_ai_extraction_run_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  proj_org_id uuid;
  meeting_proj_id uuid;
begin
  select p.organization_id
  into proj_org_id
  from public.projects p
  where p.id = new.project_id
    and p.deleted_at is null;

  if proj_org_id is null then
    raise exception 'Extraction run must reference an active project.';
  end if;

  select m.project_id
  into meeting_proj_id
  from public.meetings m
  where m.id = new.meeting_id
    and m.deleted_at is null;

  if meeting_proj_id is null or meeting_proj_id <> new.project_id then
    raise exception 'Extraction run meeting does not belong to target project.';
  end if;

  if new.organization_id is not null and new.organization_id <> proj_org_id then
    raise exception 'Cross-organization extraction run reference is not permitted.';
  end if;

  new.organization_id := proj_org_id;
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_ai_extraction_runs_sync_scope'
  ) then
    create trigger trg_ai_extraction_runs_sync_scope
      before insert or update on public.ai_extraction_runs
      for each row execute function public.sync_ai_extraction_run_scope();
  end if;
end $$;

alter table public.ai_extraction_runs enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'ai_extraction_runs' and policyname = 'ai_extraction_runs_select'
  ) then
    create policy ai_extraction_runs_select on public.ai_extraction_runs
      for select
      using (
        public.is_org_member(organization_id)
        and public.is_project_member(project_id)
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'ai_extraction_runs' and policyname = 'ai_extraction_runs_insert'
  ) then
    create policy ai_extraction_runs_insert on public.ai_extraction_runs
      for insert
      with check (
        public.is_org_member(organization_id)
        and public.can_write_project(project_id)
        and (created_by is null or created_by = auth.uid())
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'ai_extraction_runs' and policyname = 'ai_extraction_runs_update'
  ) then
    create policy ai_extraction_runs_update on public.ai_extraction_runs
      for update
      using (
        public.is_org_member(organization_id)
        and public.can_write_project(project_id)
      )
      with check (
        public.is_org_member(organization_id)
        and public.can_write_project(project_id)
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'ai_extraction_runs' and policyname = 'ai_extraction_runs_delete'
  ) then
    create policy ai_extraction_runs_delete on public.ai_extraction_runs
      for delete
      using (
        public.is_org_member(organization_id)
        and public.can_admin_project(project_id)
      );
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 3. Extend public.requirements additively
-- ------------------------------------------------------------------------------
alter table public.requirements
  add column if not exists organization_id uuid references public.organizations (id) on delete cascade,
  add column if not exists extraction_run_id uuid references public.ai_extraction_runs (id) on delete set null,
  add column if not exists extraction_status public.requirement_extraction_status not null default 'discussed',
  add column if not exists original_ai_title text,
  add column if not exists original_ai_description text,
  add column if not exists original_ai_payload jsonb not null default '{}'::jsonb,
  add column if not exists dedupe_key text,
  add column if not exists contradiction_summary text,
  add column if not exists review_notes text,
  add column if not exists reviewed_by uuid references public.profiles (id) on delete set null,
  add column if not exists reviewed_at timestamptz;

update public.requirements r
set
  organization_id = p.organization_id,
  original_ai_title = coalesce(r.original_ai_title, r.title),
  original_ai_description = coalesce(r.original_ai_description, r.description)
from public.projects p
where p.id = r.project_id
  and (
    r.organization_id is null
    or r.original_ai_title is null
    or r.original_ai_description is null
  );

alter table public.requirements
  alter column organization_id set not null;

create index if not exists idx_requirements_org_project_review
  on public.requirements (organization_id, project_id, human_review_status)
  where deleted_at is null;

create index if not exists idx_requirements_category_extraction
  on public.requirements (project_id, category, extraction_status)
  where deleted_at is null;

create unique index if not exists idx_requirements_project_dedupe_unique
  on public.requirements (project_id, dedupe_key)
  where deleted_at is null and dedupe_key is not null;

create or replace function public.sync_requirement_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  proj_org_id uuid;
  meeting_proj_id uuid;
begin
  select p.organization_id
  into proj_org_id
  from public.projects p
  where p.id = new.project_id
    and p.deleted_at is null;

  if proj_org_id is null then
    raise exception 'Requirement must reference an active project.';
  end if;

  if new.source_meeting_id is not null then
    select m.project_id
    into meeting_proj_id
    from public.meetings m
    where m.id = new.source_meeting_id
      and m.deleted_at is null;

    if meeting_proj_id is null or meeting_proj_id <> new.project_id then
      raise exception 'Requirement source meeting must belong to the same project.';
    end if;
  end if;

  if new.organization_id is not null and new.organization_id <> proj_org_id then
    raise exception 'Cross-organization requirement reference is not permitted.';
  end if;

  new.organization_id := proj_org_id;

  -- Preserve original AI snapshot on insert and forbid overwriting original AI text later
  if tg_op = 'INSERT' then
    if new.original_ai_title is null then
      new.original_ai_title := new.title;
    end if;
    if new.original_ai_description is null then
      new.original_ai_description := new.description;
    end if;
  else
    new.original_ai_title := old.original_ai_title;
    new.original_ai_description := old.original_ai_description;
    if old.original_ai_payload is not null and old.original_ai_payload <> '{}'::jsonb then
      new.original_ai_payload := old.original_ai_payload;
    end if;
  end if;

  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_requirements_sync_scope'
  ) then
    create trigger trg_requirements_sync_scope
      before insert or update on public.requirements
      for each row execute function public.sync_requirement_scope();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'requirements' and policyname = 'requirements_org_guard'
  ) then
    create policy requirements_org_guard on public.requirements
      as restrictive
      for all
      using (public.is_org_member(organization_id) and deleted_at is null)
      with check (public.is_org_member(organization_id));
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 4. Extend public.requirement_evidence additively
-- ------------------------------------------------------------------------------
alter table public.requirement_evidence
  add column if not exists organization_id uuid references public.organizations (id) on delete cascade,
  add column if not exists project_id uuid references public.projects (id) on delete cascade,
  add column if not exists extraction_run_id uuid references public.ai_extraction_runs (id) on delete set null,
  add column if not exists segment_id text,
  add column if not exists verification_status text not null default 'verified_exact'
    check (verification_status in ('verified_exact', 'verified_normalized', 'unverified_missing')),
  add column if not exists evidence_role text not null default 'supporting'
    check (evidence_role in ('supporting', 'conflicting', 'context')),
  add column if not exists chunk_index integer;

update public.requirement_evidence re
set
  project_id = r.project_id,
  organization_id = r.organization_id
from public.requirements r
where r.id = re.requirement_id
  and (re.project_id is null or re.organization_id is null);

alter table public.requirement_evidence
  alter column organization_id set not null,
  alter column project_id set not null;

create index if not exists idx_requirement_evidence_org_project
  on public.requirement_evidence (organization_id, project_id, requirement_id);

create unique index if not exists idx_requirement_evidence_unique_quote
  on public.requirement_evidence (
    requirement_id,
    coalesce(meeting_id, '00000000-0000-0000-0000-000000000000'::uuid),
    md5(quote)
  );

create or replace function public.sync_requirement_evidence_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  req_org_id uuid;
  req_proj_id uuid;
begin
  select r.organization_id, r.project_id
  into req_org_id, req_proj_id
  from public.requirements r
  where r.id = new.requirement_id;

  if req_proj_id is null then
    raise exception 'Evidence must reference an existing requirement.';
  end if;

  if new.meeting_id is not null then
    if not exists (
      select 1 from public.meetings m
      where m.id = new.meeting_id
        and m.project_id = req_proj_id
    ) then
      raise exception 'Evidence meeting must belong to the same project as the requirement.';
    end if;
  end if;

  new.organization_id := req_org_id;
  new.project_id := req_proj_id;
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_requirement_evidence_sync_scope'
  ) then
    create trigger trg_requirement_evidence_sync_scope
      before insert or update on public.requirement_evidence
      for each row execute function public.sync_requirement_evidence_scope();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'requirement_evidence' and policyname = 'requirement_evidence_org_guard'
  ) then
    create policy requirement_evidence_org_guard on public.requirement_evidence
      as restrictive
      for all
      using (public.is_org_member(organization_id))
      with check (public.is_org_member(organization_id));
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 5. Immutable requirement_reviews audit history table
-- ------------------------------------------------------------------------------
create table if not exists public.requirement_reviews (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  requirement_id uuid not null references public.requirements (id) on delete cascade,
  reviewer_user_id uuid references public.profiles (id) on delete set null,
  action text not null
    check (action in ('confirm', 'reject', 'mark_unclear', 'edit_description', 'reset_pending')),
  previous_human_review_status public.approval_status,
  new_human_review_status public.approval_status,
  previous_description text,
  new_description text,
  review_notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_requirement_reviews_req
  on public.requirement_reviews (requirement_id, created_at desc);

create index if not exists idx_requirement_reviews_org_project
  on public.requirement_reviews (organization_id, project_id, created_at desc);

create or replace function public.sync_requirement_review_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  req_org_id uuid;
  req_proj_id uuid;
begin
  select r.organization_id, r.project_id
  into req_org_id, req_proj_id
  from public.requirements r
  where r.id = new.requirement_id;

  if req_proj_id is null then
    raise exception 'Review entry must reference an existing requirement.';
  end if;

  new.organization_id := req_org_id;
  new.project_id := req_proj_id;
  if new.reviewer_user_id is null and auth.uid() is not null then
    new.reviewer_user_id := auth.uid();
  end if;

  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_requirement_reviews_sync_scope'
  ) then
    create trigger trg_requirement_reviews_sync_scope
      before insert on public.requirement_reviews
      for each row execute function public.sync_requirement_review_scope();
  end if;
end $$;

alter table public.requirement_reviews enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'requirement_reviews' and policyname = 'requirement_reviews_select'
  ) then
    create policy requirement_reviews_select on public.requirement_reviews
      for select
      using (
        public.is_org_member(organization_id)
        and public.is_project_member(project_id)
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'requirement_reviews' and policyname = 'requirement_reviews_insert'
  ) then
    create policy requirement_reviews_insert on public.requirement_reviews
      for insert
      with check (
        public.is_org_member(organization_id)
        and public.can_write_project(project_id)
        and (reviewer_user_id is null or reviewer_user_id = auth.uid())
      );
  end if;
end $$;
