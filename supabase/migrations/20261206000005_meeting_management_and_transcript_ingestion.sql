-- ==============================================================================
-- ScopeGuard Step 5 Migration: Meeting Management & Transcript Ingestion
-- ==============================================================================
-- Non-destructive additive migration layered atop 000001–000004.
-- Preserves existing meetings & project_sources tables and RLS foundations.
--
-- Covers:
--   1. Extended project_source_type ('uploaded_transcript') & meeting_status ('pending')
--   2. Extended meetings metadata, organization_id scoping, processing fields & parsed segments
--   3. Extended project_sources metadata, storage paths, extracted_text & processing fields
--   4. Triggers synchronizing organization_id, date, file path & status columns safely
--   5. Organization-isolated RESTRICTIVE RLS guards on meetings & project_sources
--   6. Private Supabase Storage bucket 'meeting-sources' & scoped RLS storage policies
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Extend enums non-destructively
-- ------------------------------------------------------------------------------
alter type public.project_source_type add value if not exists 'uploaded_transcript';
alter type public.meeting_status add value if not exists 'pending';

-- ------------------------------------------------------------------------------
-- 2. Extend public.meetings
-- ------------------------------------------------------------------------------
alter table public.meetings
  add column if not exists organization_id uuid references public.organizations (id) on delete cascade,
  add column if not exists meeting_date timestamptz,
  add column if not exists duration integer
    check (duration is null or (duration > 0 and duration <= 1440)),
  add column if not exists platform text not null default 'manual',
  add column if not exists description text,
  add column if not exists source_type public.project_source_type not null default 'manual_transcript',
  add column if not exists original_file_path text,
  add column if not exists processing_status public.meeting_status not null default 'uploaded',
  add column if not exists processing_error text,
  add column if not exists parsed_segments jsonb not null default '[]'::jsonb,
  add column if not exists transcript_metadata jsonb not null default '{}'::jsonb;

-- Backfill existing meeting rows safely from projects and existing columns
update public.meetings m
set
  organization_id = p.organization_id,
  meeting_date = coalesce(m.meeting_date, m.held_at),
  original_file_path = coalesce(m.original_file_path, m.transcript_storage_path),
  processing_status = coalesce(m.processing_status, m.status)
from public.projects p
where p.id = m.project_id
  and (
    m.organization_id is null
    or m.meeting_date is null and m.held_at is not null
    or m.original_file_path is null and m.transcript_storage_path is not null
  );

alter table public.meetings
  alter column organization_id set not null;

create index if not exists idx_meetings_org_project_date
  on public.meetings (organization_id, project_id, meeting_date desc)
  where deleted_at is null;

create index if not exists idx_meetings_processing_status
  on public.meetings (project_id, processing_status)
  where deleted_at is null;

-- ------------------------------------------------------------------------------
-- 3. Extend public.project_sources
-- ------------------------------------------------------------------------------
alter table public.project_sources
  add column if not exists organization_id uuid references public.organizations (id) on delete cascade,
  add column if not exists meeting_id uuid references public.meetings (id) on delete set null,
  add column if not exists storage_bucket text not null default 'meeting-sources',
  add column if not exists storage_path text,
  add column if not exists original_filename text,
  add column if not exists mime_type text,
  add column if not exists file_size_bytes bigint
    check (file_size_bytes is null or file_size_bytes > 0),
  add column if not exists processing_status public.meeting_status not null default 'uploaded',
  add column if not exists processing_error text,
  add column if not exists extracted_text text;

update public.project_sources ps
set organization_id = p.organization_id
from public.projects p
where p.id = ps.project_id
  and ps.organization_id is null;

alter table public.project_sources
  alter column organization_id set not null;

create index if not exists idx_project_sources_org_project
  on public.project_sources (organization_id, project_id);

create index if not exists idx_project_sources_meeting
  on public.project_sources (meeting_id);

-- ------------------------------------------------------------------------------
-- 4. Triggers keeping organization_id and mirrored meeting fields consistent
-- ------------------------------------------------------------------------------
create or replace function public.sync_meeting_consistency()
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
  where p.id = new.project_id
    and p.deleted_at is null;

  if proj_org_id is null then
    raise exception 'Meeting must reference an active project.';
  end if;

  if new.organization_id is not null and new.organization_id <> proj_org_id then
    raise exception 'Cross-organization project reference is not permitted.';
  end if;

  new.organization_id := proj_org_id;

  -- Synchronize held_at <-> meeting_date
  if new.meeting_date is null and new.held_at is not null then
    new.meeting_date := new.held_at;
  elsif new.held_at is null and new.meeting_date is not null then
    new.held_at := new.meeting_date;
  elsif tg_op = 'UPDATE' and new.meeting_date is distinct from old.meeting_date then
    new.held_at := new.meeting_date;
  elsif tg_op = 'UPDATE' and new.held_at is distinct from old.held_at then
    new.meeting_date := new.held_at;
  end if;

  -- Synchronize transcript_storage_path <-> original_file_path
  if new.original_file_path is null and new.transcript_storage_path is not null then
    new.original_file_path := new.transcript_storage_path;
  elsif new.transcript_storage_path is null and new.original_file_path is not null then
    new.transcript_storage_path := new.original_file_path;
  elsif tg_op = 'UPDATE' and new.original_file_path is distinct from old.original_file_path then
    new.transcript_storage_path := new.original_file_path;
  end if;

  -- Synchronize status <-> processing_status
  if tg_op = 'INSERT' then
    if new.processing_status is not null then
      new.status := new.processing_status;
    elsif new.status is not null then
      new.processing_status := new.status;
    end if;
  else
    if new.processing_status is distinct from old.processing_status then
      new.status := new.processing_status;
    elsif new.status is distinct from old.status then
      new.processing_status := new.status;
    end if;
  end if;

  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_meetings_sync_consistency'
  ) then
    create trigger trg_meetings_sync_consistency
      before insert or update on public.meetings
      for each row execute function public.sync_meeting_consistency();
  end if;
end $$;

create or replace function public.sync_project_source_org()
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
  where p.id = new.project_id
    and p.deleted_at is null;

  if proj_org_id is null then
    raise exception 'Project source must reference an active project.';
  end if;

  if new.organization_id is not null and new.organization_id <> proj_org_id then
    raise exception 'Cross-organization project source reference is not permitted.';
  end if;

  new.organization_id := proj_org_id;
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_project_sources_sync_org'
  ) then
    create trigger trg_project_sources_sync_org
      before insert or update on public.project_sources
      for each row execute function public.sync_project_source_org();
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 5. Restrictive Organization Isolation Guards
-- ------------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'meetings'
      and policyname = 'meetings_org_guard'
  ) then
    create policy meetings_org_guard on public.meetings
      as restrictive
      for all
      using (public.is_org_member(organization_id) and deleted_at is null)
      with check (public.is_org_member(organization_id));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'project_sources'
      and policyname = 'project_sources_org_guard'
  ) then
    create policy project_sources_org_guard on public.project_sources
      as restrictive
      for all
      using (public.is_org_member(organization_id))
      with check (public.is_org_member(organization_id));
  end if;
end $$;

-- ------------------------------------------------------------------------------
-- 6. Private Storage Bucket 'meeting-sources' & Scoped RLS Policies
-- ------------------------------------------------------------------------------
-- Path convention: <organization_id>/<project_id>/<meeting_id>/<filename>
create or replace function public.storage_object_can_access(
  object_name text,
  required_action text default 'read'
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  org_part text := split_part(object_name, '/', 1);
  proj_part text := split_part(object_name, '/', 2);
  org_uuid uuid;
  proj_uuid uuid;
begin
  if org_part !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
     or proj_part !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;

  org_uuid := org_part::uuid;
  proj_uuid := proj_part::uuid;

  if not exists (
    select 1
    from public.projects p
    where p.id = proj_uuid
      and p.organization_id = org_uuid
      and p.deleted_at is null
  ) then
    return false;
  end if;

  if required_action = 'admin' then
    return public.can_admin_project(proj_uuid);
  elsif required_action = 'write' then
    return public.can_write_project(proj_uuid);
  else
    return public.is_project_member(proj_uuid);
  end if;
end;
$$;

do $$
begin
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values (
    'meeting-sources',
    'meeting-sources',
    false,
    52428800,
    array[
      'text/plain',
      'text/markdown',
      'text/vtt',
      'application/x-subrip',
      'text/srt',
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
  )
  on conflict (id) do update
  set
    public = false,
    file_size_limit = 52428800,
    allowed_mime_types = excluded.allowed_mime_types;
exception
  when insufficient_privilege then
    raise notice 'Insufficient privilege to upsert storage.buckets directly. Configure private bucket "meeting-sources" in Supabase Storage UI.';
end $$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'meeting_sources_select'
  ) then
    create policy meeting_sources_select on storage.objects
      for select
      to authenticated
      using (
        bucket_id = 'meeting-sources'
        and public.storage_object_can_access(name, 'read')
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'meeting_sources_insert'
  ) then
    create policy meeting_sources_insert on storage.objects
      for insert
      to authenticated
      with check (
        bucket_id = 'meeting-sources'
        and public.storage_object_can_access(name, 'write')
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'meeting_sources_update'
  ) then
    create policy meeting_sources_update on storage.objects
      for update
      to authenticated
      using (
        bucket_id = 'meeting-sources'
        and public.storage_object_can_access(name, 'write')
      )
      with check (
        bucket_id = 'meeting-sources'
        and public.storage_object_can_access(name, 'write')
      );
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'meeting_sources_delete'
  ) then
    create policy meeting_sources_delete on storage.objects
      for delete
      to authenticated
      using (
        bucket_id = 'meeting-sources'
        and public.storage_object_can_access(name, 'admin')
      );
  end if;
exception
  when insufficient_privilege then
    raise notice 'Insufficient privilege for storage.objects policies. Apply policies via Supabase Storage dashboard UI using public.storage_object_can_access(name, action).';
end $$;
