# ScopeGuard Roadmap

- **Team**: DUO (2 developers)
- **Current Stage**: Step 1 — Project Foundation (**Complete / In Review**)

## Step 1: Project Foundation (Current)

- Modular Next.js App Router + strict TypeScript + Tailwind CSS v4 architecture
- Editorial warm design system (`#F7F6F2`–`#C98268`, zero blue/navy/cyan/neon)
- Loading, empty, error, and demo-banner conventions
- Layered `app -> components -> features/hooks -> services -> repositories -> lib` structure
- Zod validation for domain inputs, AI schemas, and environment variables
- PostgreSQL 16-table schema & RLS migration baseline
- Two-developer Git workflow (`main`, `develop`, `feature/*`, `fix/*`, `docs/*`, `chore/*`) + GitHub Actions CI

## Step 2: Supabase Auth, Organizations & Core Project Persistence (Next)

- Connect Supabase Auth (`/login`, `/register`, `/forgot-password`, session middleware)
- Implement `OrganizationRepository` & `ProjectRepository` backed by PostgreSQL + RLS
- Replace demo project/settings previews with live authenticated organization/project CRUD

## Subsequent Steps (Steps 3–9)

- **Step 3**: Meeting transcript upload, Supabase Storage, Whisper transcription, OpenRouter summarization
- **Step 4**: Structured requirement extraction & verbatim quote evidence mapping
- **Step 5**: Chronological decision memory & contradiction detection
- **Step 6**: Scope baseline comparison & change classification
- **Step 7**: Living Project Brief, deliverables, acceptance criteria, action items, clarifications
- **Step 8**: Client approval workflow & immutable `scope_versions` locking
- **Step 9**: External integrations (Google Meet & communication tools)

For detailed phase breakdowns, see [development/development-roadmap.md](./development/development-roadmap.md).
