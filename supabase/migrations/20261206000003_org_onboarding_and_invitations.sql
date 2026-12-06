-- ==============================================================================
-- ScopeGuard Step 3 Migration: Organization Onboarding & Secure Invitations
-- ==============================================================================
-- Non-destructive additive migration layered atop 000001 and 000002.
--
-- Covers:
--   1. Organization onboarding metadata columns (type, size, workspace purpose)
--   2. Profiles same-organization visibility policy (for Team Settings)
--   3. Updated transactional create_organization_with_owner RPC
--   4. organization_invitations table with hashed tokens, expiry & RLS
--   5. accept_organization_invitation transactional RPC (handles expiry/revocation)
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Organization onboarding metadata
-- ------------------------------------------------------------------------------
alter table public.organizations
  add column if not exists organization_type text,
  add column if not exists company_size text,
  add column if not exists workspace_purpose text;

-- ------------------------------------------------------------------------------
-- 2. Same-organization profile visibility (never leaks outside shared orgs)
-- ------------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_select_same_org'
  ) then
    create policy profiles_select_same_org on public.profiles
      for select
      using (
        exists (
          select 1
          from public.organization_members m_self
          join public.organization_members m_target
            on m_target.organization_id = m_self.organization_id
          where m_self.user_id = auth.uid()
            and m_target.user_id = profiles.id
        )
      );
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 3. Transactional Organization Onboarding RPC
-- ------------------------------------------------------------------------------
create or replace function public.create_organization_with_owner(
  org_name text,
  org_slug text,
  org_type text default null,
  org_size text default null,
  org_purpose text default null
)
returns public.organizations
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  caller_email text;
  created_org public.organizations;
begin
  if caller_id is null then
    raise exception 'Authentication required to create an organization.';
  end if;

  if length(trim(coalesce(org_name, ''))) < 2 then
    raise exception 'Organization name must be at least 2 characters.';
  end if;

  if length(trim(coalesce(org_slug, ''))) < 2 then
    raise exception 'Organization slug must be at least 2 characters.';
  end if;

  -- Ensure profile exists even if auth user predates trigger installation
  select u.email into caller_email from auth.users u where u.id = caller_id;
  insert into public.profiles (id, email)
  values (caller_id, coalesce(caller_email, ''))
  on conflict (id) do nothing;

  insert into public.organizations (
    name,
    slug,
    organization_type,
    company_size,
    workspace_purpose,
    created_by
  )
  values (
    trim(org_name),
    lower(trim(org_slug)),
    nullif(trim(coalesce(org_type, '')), ''),
    nullif(trim(coalesce(org_size, '')), ''),
    nullif(trim(coalesce(org_purpose, '')), ''),
    caller_id
  )
  returning * into created_org;

  insert into public.organization_members (organization_id, user_id, role)
  values (created_org.id, caller_id, 'owner')
  on conflict (organization_id, user_id) do nothing;

  return created_org;
end;
$$;

-- ------------------------------------------------------------------------------
-- 4. Organization Invitations (hashed tokens + expiry + strict admin RLS)
-- ------------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where t.typname = 'invitation_status'
      and n.nspname = 'public'
  ) then
    create type public.invitation_status as enum (
      'pending',
      'accepted',
      'revoked',
      'expired'
    );
  end if;
end $$;

create table if not exists public.organization_invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  email text not null,
  role public.org_member_role not null default 'member'
    check (role in ('admin', 'member')),
  status public.invitation_status not null default 'pending',
  token_hash text not null unique,
  invited_by uuid references public.profiles (id) on delete set null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_by uuid references public.profiles (id) on delete set null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  last_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_org_invitations_org
  on public.organization_invitations (organization_id, status);

create index if not exists idx_org_invitations_token_hash
  on public.organization_invitations (token_hash);

create unique index if not exists idx_org_invitations_unique_pending
  on public.organization_invitations (organization_id, lower(email))
  where status = 'pending';

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_org_invitations_updated_at'
  ) then
    create trigger trg_org_invitations_updated_at
      before update on public.organization_invitations
      for each row execute function public.set_updated_at();
  end if;
end $$;

alter table public.organization_invitations enable row level security;

create policy org_invitations_select_admin on public.organization_invitations
  for select
  using (
    public.has_org_role(
      organization_id,
      array['owner', 'admin']::public.org_member_role[]
    )
  );

create policy org_invitations_insert_admin on public.organization_invitations
  for insert
  with check (
    public.has_org_role(
      organization_id,
      array['owner', 'admin']::public.org_member_role[]
    )
    and role in ('admin', 'member')
    and (invited_by is null or invited_by = auth.uid())
  );

create policy org_invitations_update_admin on public.organization_invitations
  for update
  using (
    public.has_org_role(
      organization_id,
      array['owner', 'admin']::public.org_member_role[]
    )
  )
  with check (
    public.has_org_role(
      organization_id,
      array['owner', 'admin']::public.org_member_role[]
    )
    and role in ('admin', 'member')
  );

create policy org_invitations_delete_admin on public.organization_invitations
  for delete
  using (
    public.has_org_role(
      organization_id,
      array['owner', 'admin']::public.org_member_role[]
    )
  );

-- ------------------------------------------------------------------------------
-- 5. Secure Invitation Acceptance RPC (verifies caller email, status & expiry)
-- ------------------------------------------------------------------------------
create or replace function public.accept_organization_invitation(raw_token_hash text)
returns public.organization_invitations
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_id uuid := auth.uid();
  caller_email text;
  inv public.organization_invitations;
begin
  if caller_id is null then
    raise exception 'Authentication required to accept an invitation.';
  end if;

  select u.email into caller_email
  from auth.users u
  where u.id = caller_id;

  if caller_email is null or length(trim(caller_email)) = 0 then
    raise exception 'Authenticated account must have a verified email address.';
  end if;

  select * into inv
  from public.organization_invitations
  where token_hash = raw_token_hash
  for update;

  if inv.id is null then
    raise exception 'Invitation link is invalid.';
  end if;

  if inv.status = 'revoked' then
    raise exception 'This invitation has been revoked by an organization administrator.';
  end if;

  if inv.status = 'accepted' then
    raise exception 'This invitation has already been accepted.';
  end if;

  if inv.status = 'expired' or inv.expires_at <= now() then
    update public.organization_invitations
      set status = 'expired'
      where id = inv.id and status = 'pending';
    raise exception 'This invitation has expired. Request a new invitation.';
  end if;

  if lower(trim(caller_email)) <> lower(trim(inv.email)) then
    raise exception 'This invitation was issued for a different email address.';
  end if;

  insert into public.profiles (id, email)
  values (caller_id, caller_email)
  on conflict (id) do nothing;

  insert into public.organization_members (organization_id, user_id, role)
  values (inv.organization_id, caller_id, inv.role)
  on conflict (organization_id, user_id) do nothing;

  update public.organization_invitations
    set status = 'accepted',
        accepted_by = caller_id,
        accepted_at = now()
    where id = inv.id
    returning * into inv;

  return inv;
end;
$$;
