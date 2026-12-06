# Authentication & Authorization Plan

- **Identity Provider**: Supabase Auth (`@supabase/ssr` cookie-based sessions for App Router server components and route handlers).
- **Tenancy Model**: Users belong to one or more `organizations` via `organization_members` (`owner`, `admin`, `member`, `viewer`).
- **Phase 1 State**: Auth UI pages (`/login`, `/register`, `/forgot-password`) and Supabase client/server/middleware utilities are scaffolded; live session enforcement activates in Phase 2.
