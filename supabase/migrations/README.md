# Supabase Migrations

This directory holds PostgreSQL schema migrations for ScopeGuard.

## Current Migrations

- `20261206000001_initial_schema.sql`: Initial 16-table schema foundation, enums, indexes, immutability triggers for locked `scope_versions`, and baseline organization-scoped RLS policies.

## Pending Decisions (Phase 2)

Before running in production, review and finalize:

1. Profile creation trigger on `auth.users` insert (`handle_new_user`).
2. Organization creation onboarding policy (allowing authenticated users to create their first organization and bootstrap `owner` membership).
3. Granular RBAC enforcement inside RLS policies (`viewer` read-only vs `member`/`admin`/`owner` write permissions) and optional `project_members` table for project-level overrides.
4. Supabase Storage bucket policies for private meeting transcript/audio uploads.
