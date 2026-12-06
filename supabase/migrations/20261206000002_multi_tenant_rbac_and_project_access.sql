-- ==============================================================================
-- ScopeGuard Step 2 Migration: Multi-Tenant RBAC, Project Members & Integrity
-- ==============================================================================
-- Non-destructive, additive migration layered cleanly on top of
-- 20261206000001_initial_schema.sql.
--
-- Covers:
--   1. project_member_role enum & project_members table (project-level RBAC)
--   2. Justified soft-delete columns (deleted_at) on mutable workspace entities
--   3. Cross-entity integrity triggers (active_scope_version_id ownership)
--   4. Auth profile sync trigger & atomic organization bootstrap RPC
--   5. Role-respecting RLS policies & RESTRICTIVE write/identity guards
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Project-level membership role & table
-- ------------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'project_member_role'
      and n.nspname = 'public'
  ) then
    create type public.project_member_role as enum ('lead', 'editor', 'viewer');
  end if;
end $$;

create table if not exists public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.project_member_role not null default 'editor',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, user_id)
);

create index if not exists idx_project_members_project
  on public.project_members (project_id);

create index if not exists idx_project_members_user
  on public.project_members (user_id);

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_project_members_updated_at'
  ) then
    create trigger trg_project_members_updated_at
      before update on public.project_members
      for each row execute function public.set_updated_at();
  end if;
end $$;

alter table public.project_members enable row level security;

-- ------------------------------------------------------------------------------
-- 2. Justified soft-deletion columns (never applied to immutable scope history)
-- ------------------------------------------------------------------------------
alter table public.projects
  add column if not exists deleted_at timestamptz;

alter table public.meetings
  add column if not exists deleted_at timestamptz;

alter table public.requirements
  add column if not exists deleted_at timestamptz;

alter table public.deliverables
  add column if not exists deleted_at timestamptz;

alter table public.action_items
  add column if not exists deleted_at timestamptz;

create index if not exists idx_projects_active_org
  on public.projects (organization_id)
  where deleted_at is null;

create index if not exists idx_meetings_active_project
  on public.meetings (project_id)
  where deleted_at is null;

create index if not exists idx_requirements_active_project
  on public.requirements (project_id)
  where deleted_at is null;

-- ------------------------------------------------------------------------------
-- 3. Cross-entity integrity: active_scope_version_id must belong to the project
-- ------------------------------------------------------------------------------
create or replace function public.validate_project_active_scope_version()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  version_project_id uuid;
begin
  if new.active_scope_version_id is null then
    return new;
  end if;

  select sv.project_id
    into version_project_id
  from public.scope_versions sv
  where sv.id = new.active_scope_version_id;

  if version_project_id is distinct from new.id then
    raise exception 'active_scope_version_id % does not belong to project %',
      new.active_scope_version_id, new.id;
  end if;

  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_projects_validate_active_scope'
  ) then
    create trigger trg_projects_validate_active_scope
      before insert or update of active_scope_version_id on public.projects
      for each row execute function public.validate_project_active_scope_version();
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 4. Role-aware authorization helpers (SECURITY DEFINER, safe search_path)
-- ------------------------------------------------------------------------------
create or replace function public.has_org_role(
  target_org_id uuid,
  allowed_roles public.org_member_role[]
)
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
      and m.role = any (allowed_roles)
  );
$$;

create or replace function public.can_write_project(target_project_id uuid)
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
      and p.deleted_at is null
      and (
        om.role in ('owner', 'admin')
        or (
          om.role = 'member'
          and coalesce(pm.role, 'editor'::public.project_member_role) in ('lead', 'editor')
        )
      )
  );
$$;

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
      )
  );
$$;

create or replace function public.is_user_in_project_org(
  target_project_id uuid,
  target_user_id uuid
)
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
     and om.user_id = target_user_id
    where p.id = target_project_id
  );
$$;

-- ------------------------------------------------------------------------------
-- 5. Auth profile sync & safe organization bootstrap RPC
-- ------------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'avatar_url', '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'on_auth_user_created'
  ) then
    create trigger on_auth_user_created
      after insert on auth.users
      for each row execute function public.handle_new_user();
  end if;
end $$;

create or replace function public.create_organization_with_owner(
  org_name text,
  org_slug text
)
returns public.organizations
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  created_org public.organizations;
begin
  if caller_id is null then
    raise exception 'Authentication required to create an organization.';
  end if;

  insert into public.organizations (name, slug, created_by)
  values (trim(org_name), lower(trim(org_slug)), caller_id)
  returning * into created_org;

  insert into public.organization_members (organization_id, user_id, role)
  values (created_org.id, caller_id, 'owner')
  on conflict (organization_id, user_id) do nothing;

  return created_org;
end;
$$;

-- ------------------------------------------------------------------------------
-- 6. Complete & Role-Enforcing Multi-Tenant RLS Policies (non-destructive)
-- ------------------------------------------------------------------------------

-- profiles: allow authenticated user to insert only their own profile row
create policy profiles_insert_own on public.profiles
  for insert
  with check (id = auth.uid());

-- organizations: allow authenticated creator insert & owner/admin update
create policy organizations_insert_authenticated on public.organizations
  for insert
  with check (auth.uid() is not null and created_by = auth.uid());

create policy organizations_update_admin on public.organizations
  for update
  using (public.has_org_role(id, array['owner', 'admin']::public.org_member_role[]))
  with check (public.has_org_role(id, array['owner', 'admin']::public.org_member_role[]));

-- organization_members: only owners/admins manage members; only owners assign owner
create policy org_members_insert_admin on public.organization_members
  for insert
  with check (
    public.has_org_role(organization_id, array['owner', 'admin']::public.org_member_role[])
    and (
      role <> 'owner'::public.org_member_role
      or public.has_org_role(organization_id, array['owner']::public.org_member_role[])
    )
  );

create policy org_members_update_admin on public.organization_members
  for update
  using (public.has_org_role(organization_id, array['owner', 'admin']::public.org_member_role[]))
  with check (
    public.has_org_role(organization_id, array['owner', 'admin']::public.org_member_role[])
    and (
      role <> 'owner'::public.org_member_role
      or public.has_org_role(organization_id, array['owner']::public.org_member_role[])
    )
  );

create policy org_members_delete_owner on public.organization_members
  for delete
  using (
    public.has_org_role(organization_id, array['owner']::public.org_member_role[])
    or (
      public.has_org_role(organization_id, array['admin']::public.org_member_role[])
      and role <> 'owner'::public.org_member_role
    )
  );

-- project_members: scoped to organization membership and project admin control
create policy project_members_select_member on public.project_members
  for select
  using (public.is_project_member(project_id));

create policy project_members_insert_admin on public.project_members
  for insert
  with check (
    public.can_admin_project(project_id)
    and public.is_user_in_project_org(project_id, user_id)
  );

create policy project_members_update_admin on public.project_members
  for update
  using (public.can_admin_project(project_id))
  with check (
    public.can_admin_project(project_id)
    and public.is_user_in_project_org(project_id, user_id)
  );

create policy project_members_delete_admin on public.project_members
  for delete
  using (public.can_admin_project(project_id));

-- RESTRICTIVE role & identity guards on projects (layered over 000001 permissive policies)
create policy projects_insert_role_guard on public.projects
  as restrictive
  for insert
  with check (
    public.has_org_role(
      organization_id,
      array['owner', 'admin', 'member']::public.org_member_role[]
    )
    and (created_by is null or created_by = auth.uid())
  );

create policy projects_update_role_guard on public.projects
  as restrictive
  for update
  using (public.can_write_project(id))
  with check (public.can_write_project(id));

-- RESTRICTIVE role guards preventing 'viewer' role from mutating project records
create policy project_sources_write_guard on public.project_sources
  as restrictive
  for insert
  with check (
    public.can_write_project(project_id)
    and (created_by is null or created_by = auth.uid())
  );

create policy project_sources_update_guard on public.project_sources
  as restrictive
  for update
  using (public.can_write_project(project_id))
  with check (public.can_write_project(project_id));

create policy project_sources_delete_guard on public.project_sources
  as restrictive
  for delete
  using (public.can_admin_project(project_id));

create policy meetings_insert_guard on public.meetings
  as restrictive
  for insert
  with check (
    public.can_write_project(project_id)
    and (created_by is null or created_by = auth.uid())
  );

create policy meetings_update_guard on public.meetings
  as restrictive
  for update
  using (public.can_write_project(project_id))
  with check (public.can_write_project(project_id));

create policy meetings_delete_guard on public.meetings
  as restrictive
  for delete
  using (public.can_admin_project(project_id));

create policy requirements_insert_guard on public.requirements
  as restrictive
  for insert
  with check (
    public.can_write_project(project_id)
    and (created_by is null or created_by = auth.uid())
  );

create policy requirements_update_guard on public.requirements
  as restrictive
  for update
  using (public.can_write_project(project_id))
  with check (public.can_write_project(project_id));

create policy requirements_delete_guard on public.requirements
  as restrictive
  for delete
  using (public.can_admin_project(project_id));

create policy requirement_evidence_insert_guard on public.requirement_evidence
  as restrictive
  for insert
  with check (
    exists (
      select 1 from public.requirements r
      where r.id = requirement_id
        and public.can_write_project(r.project_id)
    )
  );

create policy requirement_evidence_update_guard on public.requirement_evidence
  as restrictive
  for update
  using (
    exists (
      select 1 from public.requirements r
      where r.id = requirement_id
        and public.can_write_project(r.project_id)
    )
  );

create policy requirement_evidence_delete_guard on public.requirement_evidence
  as restrictive
  for delete
  using (
    exists (
      select 1 from public.requirements r
      where r.id = requirement_id
        and public.can_admin_project(r.project_id)
    )
  );

create policy decisions_insert_guard on public.decisions
  as restrictive
  for insert
  with check (public.can_write_project(project_id));

create policy decisions_update_guard on public.decisions
  as restrictive
  for update
  using (public.can_write_project(project_id))
  with check (public.can_write_project(project_id));

create policy decisions_delete_guard on public.decisions
  as restrictive
  for delete
  using (public.can_admin_project(project_id));

create policy deliverables_insert_guard on public.deliverables
  as restrictive
  for insert
  with check (public.can_write_project(project_id));

create policy deliverables_update_guard on public.deliverables
  as restrictive
  for update
  using (public.can_write_project(project_id))
  with check (public.can_write_project(project_id));

create policy deliverables_delete_guard on public.deliverables
  as restrictive
  for delete
  using (public.can_admin_project(project_id));

create policy acceptance_criteria_insert_guard on public.acceptance_criteria
  as restrictive
  for insert
  with check (
    exists (
      select 1 from public.deliverables d
      where d.id = deliverable_id
        and public.can_write_project(d.project_id)
    )
  );

create policy acceptance_criteria_update_guard on public.acceptance_criteria
  as restrictive
  for update
  using (
    exists (
      select 1 from public.deliverables d
      where d.id = deliverable_id
        and public.can_write_project(d.project_id)
    )
  );

create policy acceptance_criteria_delete_guard on public.acceptance_criteria
  as restrictive
  for delete
  using (
    exists (
      select 1 from public.deliverables d
      where d.id = deliverable_id
        and public.can_admin_project(d.project_id)
    )
  );

create policy action_items_insert_guard on public.action_items
  as restrictive
  for insert
  with check (public.can_write_project(project_id));

create policy action_items_update_guard on public.action_items
  as restrictive
  for update
  using (public.can_write_project(project_id))
  with check (public.can_write_project(project_id));

create policy action_items_delete_guard on public.action_items
  as restrictive
  for delete
  using (public.can_admin_project(project_id));

create policy scope_versions_insert_guard on public.scope_versions
  as restrictive
  for insert
  with check (
    public.can_write_project(project_id)
    and (created_by is null or created_by = auth.uid())
  );

create policy scope_changes_insert_guard on public.scope_changes
  as restrictive
  for insert
  with check (public.can_write_project(project_id));

create policy scope_changes_update_guard on public.scope_changes
  as restrictive
  for update
  using (public.can_write_project(project_id))
  with check (public.can_write_project(project_id));

create policy scope_changes_delete_guard on public.scope_changes
  as restrictive
  for delete
  using (public.can_admin_project(project_id));

create policy scope_approvals_insert_guard on public.scope_approvals
  as restrictive
  for insert
  with check (
    public.can_write_project(project_id)
    and (decided_by is null or decided_by = auth.uid())
  );

create policy clarification_questions_insert_guard on public.clarification_questions
  as restrictive
  for insert
  with check (public.can_write_project(project_id));

create policy clarification_questions_update_guard on public.clarification_questions
  as restrictive
  for update
  using (public.can_write_project(project_id))
  with check (public.can_write_project(project_id));

create policy clarification_questions_delete_guard on public.clarification_questions
  as restrictive
  for delete
  using (public.can_admin_project(project_id));
