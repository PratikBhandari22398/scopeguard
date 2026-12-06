-- ==============================================================================
-- ScopeGuard Step 4 Migration: Core Project Management & Lifecycle
-- ==============================================================================
-- Non-destructive additive migration layered atop 000001, 000002, and 000003.
-- Inspects and preserves existing project_members table created in 000002.
--
-- Covers:
--   1. Extended project_status lifecycle values ('draft', 'planning', 'on_hold')
--   2. project_priority enum ('low', 'medium', 'high', 'critical')
--   3. Project metadata columns (client contact, type, dates, budget, owner, goals, notes, progress, archived_at)
--   4. Updated can_admin_project() + automatic project creator 'lead' trigger
--   5. Safe projects DELETE RLS policy (owner/admin/project lead only)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Extend project_status enum non-destructively
-- ------------------------------------------------------------------------------
alter type public.project_status add value if not exists 'draft';
alter type public.project_status add value if not exists 'planning';
alter type public.project_status add value if not exists 'on_hold';

-- ------------------------------------------------------------------------------
-- 2. Create project_priority enum if missing
-- ------------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'project_priority'
      and n.nspname = 'public'
  ) then
    create type public.project_priority as enum ('low', 'medium', 'high', 'critical');
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 3. Add Core Project Management columns to public.projects
-- ------------------------------------------------------------------------------
alter table public.projects
  add column if not exists client_contact_email text,
  add column if not exists project_type text not null default 'software_delivery',
  add column if not exists start_date date,
  add column if not exists expected_deadline date,
  add column if not exists estimated_budget numeric(12, 2),
  add column if not exists currency text not null default 'USD',
  add column if not exists priority public.project_priority not null default 'medium',
  add column if not exists owner_user_id uuid references public.profiles (id) on delete set null,
  add column if not exists goals text,
  add column if not exists notes text,
  add column if not exists progress_percent integer not null default 0
    check (progress_percent >= 0 and progress_percent <= 100),
  add column if not exists archived_at timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'projects_date_range_check'
  ) then
    alter table public.projects
      add constraint projects_date_range_check
      check (
        start_date is null
        or expected_deadline is null
        or expected_deadline >= start_date
      );
  end if;
end $$;

create index if not exists idx_projects_deadline
  on public.projects (organization_id, expected_deadline)
  where deleted_at is null;

create index if not exists idx_projects_updated_at
  on public.projects (organization_id, updated_at desc)
  where deleted_at is null;

-- ------------------------------------------------------------------------------
-- 4. Update can_admin_project & auto-assign project lead on project creation
-- ------------------------------------------------------------------------------
create or replace function public.can_admin_project(target_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.projects p
    join public.organization_members om
      on om.organization_id = p.organization_id
     and om.user_id = auth.uid()
    left join public.project_members pm
      on pm.project_id = p.id
     and pm.user_id = auth.uid()
    where p.id = target_project_id
      and (
        om.role in ('owner', 'admin')
        or pm.role = 'lead'::public.project_member_role
        or p.owner_user_id = auth.uid()
        or p.created_by = auth.uid()
      )
  );
$$;

create or replace function public.handle_new_project_lead()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  lead_user_id uuid := coalesce(new.owner_user_id, new.created_by);
begin
  if lead_user_id is not null and public.is_user_in_project_org(new.id, lead_user_id) then
    insert into public.project_members (project_id, user_id, role)
    values (new.id, lead_user_id, 'lead')
    on conflict (project_id, user_id) do update
      set role = 'lead';
  end if;
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_projects_assign_initial_lead'
  ) then
    create trigger trg_projects_assign_initial_lead
      after insert on public.projects
      for each row execute function public.handle_new_project_lead();
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 5. Safe DELETE RLS policy for projects (only org owner/admin or project lead)
-- ------------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'projects'
      and policyname = 'projects_delete_admin'
  ) then
    create policy projects_delete_admin on public.projects
      for delete
      using (public.can_admin_project(id));
  end if;
end $$;
