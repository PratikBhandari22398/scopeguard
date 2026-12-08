-- ==============================================================================
-- ScopeGuard Step 7–9 & Step 6 Hardening Migration
-- ==============================================================================
-- Non-destructive additive migration layered atop 000001–000006.
-- Safe for single-run execution in Supabase SQL Editor (no ALTER TYPE ADD VALUE).
--
-- Covers:
--   1. Step 6 hardening:
--      - sync_requirement_scope: allow updates when source_meeting_id is soft-deleted
--      - sync_ai_extraction_run_scope: allow status completion/failure on soft-deleted parents
--      - protect_requirement_client_approval: DB-level guard on client_approval_status
--      - idx_ai_extraction_runs_one_active: prevent concurrent processing runs per meeting
--      - meeting-sources storage bucket: add application/json MIME support
--   2. Decision Intelligence (Step 7):
--      - Additive columns on public.decisions + immutable public.decision_history
--   3. Scope Change Intelligence (Step 8):
--      - Additive columns on public.scope_versions, public.scope_changes, public.scope_approvals
--      - SECURITY DEFINER approve_scope_change_tx / lock_scope_version_tx RPCs
--   4. Deliverables, Action Items & Dynamic Brief (Step 9):
--      - Additive columns on public.deliverables, public.acceptance_criteria,
--        public.action_items, public.clarification_questions
--   5. Organization/project scope triggers, indexes & RLS org guards for all tables
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 0. Preflight Enum Compatibility Check (read-only, non-destructive)
-- ------------------------------------------------------------------------------
do $$
declare
  missing_labels text[];
begin
  if to_regtype('public.approval_status') is null then
    raise exception 'Required enum public.approval_status does not exist. Apply migrations 000001-000006 first.';
  end if;

  select array_agg(req_label)
  into missing_labels
  from unnest(array['draft', 'pending_review', 'approved', 'rejected']) as req_label
  where not exists (
    select 1
    from pg_enum e
    join pg_type t on t.oid = e.enumtypid
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'approval_status'
      and e.enumlabel = req_label
  );

  if missing_labels is not null then
    raise exception 'public.approval_status is missing required labels: %', missing_labels;
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 1. Step 6 Hardening: Trigger & Index Fixes
-- ------------------------------------------------------------------------------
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
    and (tg_op = 'UPDATE' or p.deleted_at is null);

  if proj_org_id is null then
    raise exception 'Extraction run must reference an active project.';
  end if;

  select m.project_id
  into meeting_proj_id
  from public.meetings m
  where m.id = new.meeting_id
    and (tg_op = 'UPDATE' or m.deleted_at is null);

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
    and (tg_op = 'UPDATE' or p.deleted_at is null);

  if proj_org_id is null then
    raise exception 'Requirement must reference an active project.';
  end if;

  -- Allow UPDATE when a previously linked source meeting was later soft-deleted
  if new.source_meeting_id is not null then
    select m.project_id
    into meeting_proj_id
    from public.meetings m
    where m.id = new.source_meeting_id
      and (tg_op = 'UPDATE' or m.deleted_at is null);

    if meeting_proj_id is null or meeting_proj_id <> new.project_id then
      raise exception 'Requirement source meeting must belong to the same project.';
    end if;
  end if;

  if new.organization_id is not null and new.organization_id <> proj_org_id then
    raise exception 'Cross-organization requirement reference is not permitted.';
  end if;

  new.organization_id := proj_org_id;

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

create or replace function public.protect_requirement_client_approval()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.client_approval_status is distinct from old.client_approval_status then
    if current_setting('scopeguard.allow_client_approval_update', true) <> 'on' then
      raise exception 'client_approval_status can only be changed through an authorized scope approval workflow.';
    end if;
  end if;
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_requirements_protect_client_approval'
  ) then
    create trigger trg_requirements_protect_client_approval
      before update on public.requirements
      for each row execute function public.protect_requirement_client_approval();
  end if;
end $$;

create unique index if not exists idx_ai_extraction_runs_one_active
  on public.ai_extraction_runs (meeting_id)
  where status = 'processing';

do $$
begin
  update storage.buckets
  set allowed_mime_types = array[
    'text/plain',
    'text/markdown',
    'text/vtt',
    'application/x-subrip',
    'text/srt',
    'application/json',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'audio/mpeg',
    'audio/mp3',
    'audio/wav',
    'audio/x-wav',
    'audio/mp4',
    'audio/m4a',
    'audio/x-m4a',
    'audio/webm'
  ]
  where id = 'meeting-sources';
exception
  when insufficient_privilege then
    raise notice 'Insufficient privilege to update storage.buckets allowed_mime_types.';
end $$;

-- ------------------------------------------------------------------------------
-- 2. Decision Intelligence (Step 7)
-- ------------------------------------------------------------------------------
alter table public.decisions
  add column if not exists organization_id uuid references public.organizations (id) on delete cascade,
  add column if not exists requirement_id uuid references public.requirements (id) on delete set null,
  add column if not exists lifecycle_status text not null default 'proposed'
    check (lifecycle_status in ('proposed', 'accepted', 'rejected', 'superseded')),
  add column if not exists owner_user_id uuid references public.profiles (id) on delete set null,
  add column if not exists evidence_quote text,
  add column if not exists speaker text,
  add column if not exists timestamp_label text,
  add column if not exists extraction_run_id uuid references public.ai_extraction_runs (id) on delete set null,
  add column if not exists ai_confidence numeric(4, 3)
    check (ai_confidence is null or (ai_confidence >= 0 and ai_confidence <= 1)),
  add column if not exists reviewed_by uuid references public.profiles (id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists review_notes text,
  add column if not exists created_by uuid references public.profiles (id) on delete set null,
  add column if not exists deleted_at timestamptz;

update public.decisions d
set
  organization_id = p.organization_id,
  lifecycle_status = case d.status::text
    when 'active' then 'accepted'
    when 'superseded' then 'superseded'
    when 'revoked' then 'rejected'
    else 'proposed'
  end
from public.projects p
where p.id = d.project_id
  and d.organization_id is null;

alter table public.decisions
  alter column organization_id set not null;

create index if not exists idx_decisions_org_project
  on public.decisions (organization_id, project_id, lifecycle_status)
  where deleted_at is null;

create or replace function public.sync_decision_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  proj_org_id uuid;
  meeting_proj_id uuid;
  req_proj_id uuid;
begin
  select p.organization_id
  into proj_org_id
  from public.projects p
  where p.id = new.project_id
    and (tg_op = 'UPDATE' or p.deleted_at is null);

  if proj_org_id is null then
    raise exception 'Decision must reference an active project.';
  end if;

  if new.meeting_id is not null then
    select m.project_id into meeting_proj_id from public.meetings m where m.id = new.meeting_id;
    if meeting_proj_id is null or meeting_proj_id <> new.project_id then
      raise exception 'Decision meeting must belong to the same project.';
    end if;
  end if;

  if new.requirement_id is not null then
    select r.project_id into req_proj_id from public.requirements r where r.id = new.requirement_id;
    if req_proj_id is null or req_proj_id <> new.project_id then
      raise exception 'Decision requirement must belong to the same project.';
    end if;
  end if;

  if new.organization_id is not null and new.organization_id <> proj_org_id then
    raise exception 'Cross-organization decision reference is not permitted.';
  end if;

  new.organization_id := proj_org_id;
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_decisions_sync_scope'
  ) then
    create trigger trg_decisions_sync_scope
      before insert or update on public.decisions
      for each row execute function public.sync_decision_scope();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'decisions' and policyname = 'decisions_org_guard'
  ) then
    create policy decisions_org_guard on public.decisions
      as restrictive
      for all
      using (public.is_org_member(organization_id) and deleted_at is null)
      with check (public.is_org_member(organization_id));
  end if;
end $$;

create table if not exists public.decision_history (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  decision_id uuid not null references public.decisions (id) on delete cascade,
  actor_user_id uuid references public.profiles (id) on delete set null,
  action text not null
    check (action in ('created', 'accepted', 'rejected', 'superseded', 'edited', 'reopened')),
  previous_status text,
  new_status text not null,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_decision_history_decision
  on public.decision_history (decision_id, created_at desc);

create or replace function public.sync_decision_history_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  dec_org_id uuid;
  dec_proj_id uuid;
begin
  select d.organization_id, d.project_id
  into dec_org_id, dec_proj_id
  from public.decisions d
  where d.id = new.decision_id;

  if dec_proj_id is null then
    raise exception 'Decision history entry must reference an existing decision.';
  end if;

  new.organization_id := dec_org_id;
  new.project_id := dec_proj_id;
  if new.actor_user_id is null and auth.uid() is not null then
    new.actor_user_id := auth.uid();
  end if;
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_decision_history_sync_scope'
  ) then
    create trigger trg_decision_history_sync_scope
      before insert on public.decision_history
      for each row execute function public.sync_decision_history_scope();
  end if;
end $$;

alter table public.decision_history enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'decision_history' and policyname = 'decision_history_select'
  ) then
    create policy decision_history_select on public.decision_history
      for select
      using (public.is_org_member(organization_id) and public.is_project_member(project_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'decision_history' and policyname = 'decision_history_insert'
  ) then
    create policy decision_history_insert on public.decision_history
      for insert
      with check (
        public.is_org_member(organization_id)
        and public.can_write_project(project_id)
        and (actor_user_id is null or actor_user_id = auth.uid())
      );
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 3. Scope Change Intelligence (Step 8)
-- ------------------------------------------------------------------------------
alter table public.scope_versions
  add column if not exists organization_id uuid references public.organizations (id) on delete cascade;

update public.scope_versions sv
set organization_id = p.organization_id
from public.projects p
where p.id = sv.project_id
  and sv.organization_id is null;

alter table public.scope_versions
  alter column organization_id set not null;

alter table public.scope_changes
  add column if not exists organization_id uuid references public.organizations (id) on delete cascade,
  add column if not exists decision_id uuid references public.decisions (id) on delete set null,
  add column if not exists explanation text,
  add column if not exists evidence_quotes jsonb not null default '[]'::jsonb,
  add column if not exists effort_impact text,
  add column if not exists timeline_impact text,
  add column if not exists cost_impact text,
  add column if not exists dependency_impact text,
  add column if not exists impact_certainty text not null default 'unknown'
    check (impact_certainty in ('measured', 'estimated', 'unknown')),
  add column if not exists contradiction_details text,
  add column if not exists reviewed_by uuid references public.profiles (id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists review_notes text,
  add column if not exists created_by uuid references public.profiles (id) on delete set null;

update public.scope_changes sc
set organization_id = p.organization_id
from public.projects p
where p.id = sc.project_id
  and sc.organization_id is null;

alter table public.scope_changes
  alter column organization_id set not null;

alter table public.scope_approvals
  add column if not exists organization_id uuid references public.organizations (id) on delete cascade;

update public.scope_approvals sa
set organization_id = p.organization_id
from public.projects p
where p.id = sa.project_id
  and sa.organization_id is null;

alter table public.scope_approvals
  alter column organization_id set not null;

create index if not exists idx_scope_changes_org_project_review
  on public.scope_changes (organization_id, project_id, review_status, created_at desc);

create or replace function public.sync_project_child_org()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  proj_org_id uuid;
begin
  select p.organization_id
  into proj_org_id
  from public.projects p
  where p.id = new.project_id;

  if proj_org_id is null then
    raise exception 'Record must reference an existing project.';
  end if;

  if new.organization_id is not null and new.organization_id <> proj_org_id then
    raise exception 'Cross-organization reference is not permitted.';
  end if;

  new.organization_id := proj_org_id;
  return new;
end;
$$;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_scope_versions_sync_org') then
    create trigger trg_scope_versions_sync_org
      before insert or update on public.scope_versions
      for each row execute function public.sync_project_child_org();
  end if;

  if not exists (select 1 from pg_trigger where tgname = 'trg_scope_changes_sync_org') then
    create trigger trg_scope_changes_sync_org
      before insert or update on public.scope_changes
      for each row execute function public.sync_project_child_org();
  end if;

  if not exists (select 1 from pg_trigger where tgname = 'trg_scope_approvals_sync_org') then
    create trigger trg_scope_approvals_sync_org
      before insert or update on public.scope_approvals
      for each row execute function public.sync_project_child_org();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'scope_versions' and policyname = 'scope_versions_org_guard'
  ) then
    create policy scope_versions_org_guard on public.scope_versions
      as restrictive for all
      using (public.is_org_member(organization_id))
      with check (public.is_org_member(organization_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'scope_changes' and policyname = 'scope_changes_org_guard'
  ) then
    create policy scope_changes_org_guard on public.scope_changes
      as restrictive for all
      using (public.is_org_member(organization_id))
      with check (public.is_org_member(organization_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'scope_approvals' and policyname = 'scope_approvals_org_guard'
  ) then
    create policy scope_approvals_org_guard on public.scope_approvals
      as restrictive for all
      using (public.is_org_member(organization_id))
      with check (public.is_org_member(organization_id));
  end if;
end $$;

-- Secure RPC to lock a baseline scope version & record formal stakeholder approval
create or replace function public.lock_scope_version_with_approval(
  target_project_id uuid,
  version_label text,
  snapshot jsonb,
  approval_notes text default null
)
returns public.scope_versions
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  proj_org_id uuid;
  next_ver integer;
  created_ver public.scope_versions;
begin
  if caller_id is null or not public.can_admin_project(target_project_id) then
    raise exception 'Only project admins/leads or organization owners/admins can lock an approved scope baseline.';
  end if;

  select p.organization_id into proj_org_id
  from public.projects p
  where p.id = target_project_id and p.deleted_at is null;

  if proj_org_id is null then
    raise exception 'Active project not found.';
  end if;

  select coalesce(max(version_number), 0) + 1 into next_ver
  from public.scope_versions
  where project_id = target_project_id;

  update public.scope_versions
  set is_baseline = false
  where project_id = target_project_id and is_baseline = true and locked_at is null;

  insert into public.scope_versions (
    organization_id,
    project_id,
    version_number,
    label,
    is_baseline,
    approval_status,
    snapshot_json,
    created_by,
    locked_at
  )
  values (
    proj_org_id,
    target_project_id,
    next_ver,
    trim(coalesce(nullif(version_label, ''), 'Baseline v' || next_ver)),
    true,
    'approved',
    coalesce(snapshot, '{}'::jsonb),
    caller_id,
    now()
  )
  returning * into created_ver;

  update public.projects
  set active_scope_version_id = created_ver.id
  where id = target_project_id;

  insert into public.scope_approvals (
    organization_id,
    project_id,
    scope_version_id,
    status,
    decided_by,
    decision_notes,
    decided_at
  )
  values (
    proj_org_id,
    target_project_id,
    created_ver.id,
    'approved',
    caller_id,
    approval_notes,
    now()
  );

  perform set_config('scopeguard.allow_client_approval_update', 'on', true);
  update public.requirements
  set client_approval_status = 'approved'
  where project_id = target_project_id
    and deleted_at is null
    and human_review_status = 'approved';

  return created_ver;
end;
$$;

-- ------------------------------------------------------------------------------
-- 4. Deliverables, Acceptance Criteria, Action Items & Clarifications (Step 9)
-- ------------------------------------------------------------------------------
alter table public.deliverables
  add column if not exists organization_id uuid references public.organizations (id) on delete cascade,
  add column if not exists status text not null default 'pending'
    check (status in ('pending', 'in_progress', 'completed', 'blocked')),
  add column if not exists owner_user_id uuid references public.profiles (id) on delete set null,
  add column if not exists owner_name text,
  add column if not exists progress_percent integer not null default 0
    check (progress_percent >= 0 and progress_percent <= 100),
  add column if not exists created_by uuid references public.profiles (id) on delete set null;

update public.deliverables d
set organization_id = p.organization_id
from public.projects p
where p.id = d.project_id
  and d.organization_id is null;

alter table public.deliverables
  alter column organization_id set not null;

alter table public.acceptance_criteria
  add column if not exists organization_id uuid references public.organizations (id) on delete cascade,
  add column if not exists project_id uuid references public.projects (id) on delete cascade;

update public.acceptance_criteria ac
set
  project_id = d.project_id,
  organization_id = d.organization_id
from public.deliverables d
where d.id = ac.deliverable_id
  and (ac.project_id is null or ac.organization_id is null);

alter table public.acceptance_criteria
  alter column organization_id set not null,
  alter column project_id set not null;

create or replace function public.sync_acceptance_criteria_scope()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  del_org_id uuid;
  del_proj_id uuid;
begin
  select d.organization_id, d.project_id
  into del_org_id, del_proj_id
  from public.deliverables d
  where d.id = new.deliverable_id;

  if del_proj_id is null then
    raise exception 'Acceptance criterion must reference an existing deliverable.';
  end if;

  new.organization_id := del_org_id;
  new.project_id := del_proj_id;
  return new;
end;
$$;

alter table public.action_items
  add column if not exists organization_id uuid references public.organizations (id) on delete cascade,
  add column if not exists decision_id uuid references public.decisions (id) on delete set null,
  add column if not exists description text,
  add column if not exists priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high', 'critical')),
  add column if not exists source_quote text,
  add column if not exists speaker text,
  add column if not exists timestamp_label text,
  add column if not exists extraction_run_id uuid references public.ai_extraction_runs (id) on delete set null,
  add column if not exists created_by uuid references public.profiles (id) on delete set null;

update public.action_items ai
set organization_id = p.organization_id
from public.projects p
where p.id = ai.project_id
  and ai.organization_id is null;

alter table public.action_items
  alter column organization_id set not null;

alter table public.clarification_questions
  add column if not exists organization_id uuid references public.organizations (id) on delete cascade,
  add column if not exists asked_by uuid references public.profiles (id) on delete set null,
  add column if not exists answered_by uuid references public.profiles (id) on delete set null,
  add column if not exists answered_at timestamptz,
  add column if not exists deleted_at timestamptz;

update public.clarification_questions cq
set organization_id = p.organization_id
from public.projects p
where p.id = cq.project_id
  and cq.organization_id is null;

alter table public.clarification_questions
  alter column organization_id set not null;

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'trg_deliverables_sync_org') then
    create trigger trg_deliverables_sync_org
      before insert or update on public.deliverables
      for each row execute function public.sync_project_child_org();
  end if;

  if not exists (select 1 from pg_trigger where tgname = 'trg_acceptance_criteria_sync_scope') then
    create trigger trg_acceptance_criteria_sync_scope
      before insert or update on public.acceptance_criteria
      for each row execute function public.sync_acceptance_criteria_scope();
  end if;

  if not exists (select 1 from pg_trigger where tgname = 'trg_action_items_sync_org') then
    create trigger trg_action_items_sync_org
      before insert or update on public.action_items
      for each row execute function public.sync_project_child_org();
  end if;

  if not exists (select 1 from pg_trigger where tgname = 'trg_clarifications_sync_org') then
    create trigger trg_clarifications_sync_org
      before insert or update on public.clarification_questions
      for each row execute function public.sync_project_child_org();
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'deliverables' and policyname = 'deliverables_org_guard'
  ) then
    create policy deliverables_org_guard on public.deliverables
      as restrictive for all
      using (public.is_org_member(organization_id) and deleted_at is null)
      with check (public.is_org_member(organization_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'acceptance_criteria' and policyname = 'acceptance_criteria_org_guard'
  ) then
    create policy acceptance_criteria_org_guard on public.acceptance_criteria
      as restrictive for all
      using (public.is_org_member(organization_id))
      with check (public.is_org_member(organization_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'action_items' and policyname = 'action_items_org_guard'
  ) then
    create policy action_items_org_guard on public.action_items
      as restrictive for all
      using (public.is_org_member(organization_id) and deleted_at is null)
      with check (public.is_org_member(organization_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'clarification_questions' and policyname = 'clarifications_org_guard'
  ) then
    create policy clarifications_org_guard on public.clarification_questions
      as restrictive for all
      using (public.is_org_member(organization_id) and deleted_at is null)
      with check (public.is_org_member(organization_id));
  end if;
end $$;

-- Explicit table grants for authenticated role (RLS policies remain enforced)
grant select, insert, update, delete on
  public.decisions,
  public.decision_history,
  public.scope_versions,
  public.scope_changes,
  public.scope_approvals,
  public.deliverables,
  public.acceptance_criteria,
  public.action_items,
  public.clarification_questions
to authenticated;

create or replace function public.review_scope_change_tx(
  target_change_id uuid,
  next_review_status public.approval_status,
  next_notes text default null
)
returns public.scope_changes
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  existing_sc public.scope_changes;
  updated_sc public.scope_changes;
begin
  select * into existing_sc from public.scope_changes where id = target_change_id;
  if existing_sc.id is null then
    raise exception 'Scope change not found.';
  end if;

  if caller_id is null or not public.can_write_project(existing_sc.project_id) then
    raise exception 'Insufficient permission to review scope changes.';
  end if;

  if next_review_status = 'approved' and not public.can_admin_project(existing_sc.project_id) then
    raise exception 'Only project leads or organization admins/owners can formally approve scope changes.';
  end if;

  update public.scope_changes
  set
    review_status = next_review_status,
    reviewed_by = caller_id,
    reviewed_at = now(),
    review_notes = next_notes
  where id = target_change_id
  returning * into updated_sc;

  insert into public.scope_approvals (
    organization_id,
    project_id,
    scope_change_id,
    status,
    decided_by,
    decision_notes,
    decided_at
  )
  values (
    existing_sc.organization_id,
    existing_sc.project_id,
    existing_sc.id,
    next_review_status,
    caller_id,
    next_notes,
    now()
  );

  if existing_sc.target_requirement_id is not null and next_review_status in ('approved', 'rejected') then
    perform set_config('scopeguard.allow_client_approval_update', 'on', true);
    update public.requirements
    set client_approval_status = next_review_status
    where id = existing_sc.target_requirement_id;
  end if;

  return updated_sc;
end;
$$;

grant execute on function public.lock_scope_version_with_approval(
  uuid,
  text,
  jsonb,
  text
) to authenticated;

grant execute on function public.review_scope_change_tx(
  uuid,
  public.approval_status,
  text
) to authenticated;
