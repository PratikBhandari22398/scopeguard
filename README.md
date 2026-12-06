# ScopeGuard

> **"Your project's memory. Your scope's protection."**

ScopeGuard is an **AI-Powered Project Scope Intelligence Platform** built by **Team DUO** (2 developers) that transforms unstructured client conversations into structured project requirements, maintains persistent project memory, tracks decisions and evidence, and identifies scope changes against an approved project baseline.

---

## Problem Statement

Agencies, product studios, and engineering teams lose alignment across scattered client calls, chat notes, and documents. Decisions get forgotten, requirements stay ambiguous, and new client requests silently creep into delivery without formal change tracking.

## Product Solution & Core Intelligence Engines

ScopeGuard organizes delivery governance around three intelligence engines:

1. **Meeting-to-Scope Intelligence**: Converts meeting transcripts (and planned Whisper audio transcriptions) into structured requirements, deliverables, acceptance criteria, and action items.
2. **Evidence & Decision Intelligence**: Backs requirements with verbatim transcript quotes, speaker attribution, and timestamps while maintaining a chronological decision ledger.
3. **Scope Change Intelligence**: Compares incoming requests against immutable approved scope baselines (`scope_versions`) and classifies deltas (`added`, `modified`, `removed`, `clarification`, `contradiction`, `pending`).

---

## Current Implementation Status (Phase 1 Foundation)

We clearly separate what is **implemented**, **scaffolded**, and **planned**:

| Area                                                                    | Status                       | Notes                                                                                           |
| ----------------------------------------------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------- |
| Next.js App Router + Strict TypeScript + Tailwind v4                    | **Implemented**              | Editorial warm theme, responsive shell, accessible native `<dialog>` modals                     |
| Quality & CI Tooling                                                    | **Implemented**              | ESLint, Prettier, TypeScript strict check, Vitest unit/integration tests, GitHub Actions CI     |
| `GET /api/health`                                                       | **Implemented**              | Reports service metadata & env readiness without leaking secrets                                |
| Dashboard & 10 Workspace Routes                                         | **Scaffolded**               | Navigable UI with clearly labeled demo/sample data & validated preview forms                    |
| Domain Types & Zod Schemas                                              | **Implemented / Scaffolded** | Separates AI confidence, evidence availability, human review, and client approval               |
| PostgreSQL 16-Table Schema & RLS                                        | **Scaffolded**               | Migration-ready SQL in `supabase/migrations/20261206000001_initial_schema.sql`                  |
| OpenRouter AI & Whisper Abstractions                                    | **Scaffolded**               | Provider interfaces, Zod output schemas, and dev-only `MockAIProvider` (no live paid calls yet) |
| Domain API Routes (`/api/projects`, `/api/meetings`, `/api/ai/*`, etc.) | **Scaffolded**               | Validate requests with Zod (`400` on invalid) and honestly return `501 Not Implemented`         |
| Supabase Auth, DB Persistence, Live AI, Google Meet                     | **Planned**                  | Scheduled across Phases 2–9                                                                     |

---

## Technology Stack

- **Frontend**: Next.js (App Router), React, TypeScript (strict), Tailwind CSS v4, shadcn/ui-style primitives, Lucide React, React Hook Form, Zod
- **Backend**: Next.js Route Handlers, Service Layer (`src/services/`), Repository Layer (`src/repositories/`)
- **Database & Auth**: Supabase + PostgreSQL with Row Level Security (RLS)
- **AI Gateway**: OpenRouter provider abstraction + Zod structured-output validation
- **Transcription**: Whisper-compatible transcription interface (`src/lib/transcription/`)
- **Deployment & CI**: Vercel-ready build + GitHub Actions (`ci.yml`, `pull-request-checks.yml`)

---

## Directory Structure

```text
scopeguard/
├── .github/                  # CI workflows, PR/Issue templates, CONTRIBUTING, CODEOWNERS
├── docs/                     # Architecture, DB, API, feature specs, security, ADRs, workflows
├── public/                   # Static icons & image guidelines
├── scripts/                  # check-env.ts & validate-project.ts
├── supabase/                 # config.toml, migrations/, seed.sql
├── tests/                    # unit/, integration/, e2e/
└── src/
    ├── app/                  # App Router pages ((auth), (dashboard), api/)
    ├── components/           # UI primitives, shell layout, domain preview views
    ├── config/               # app.config.ts (brand, Team DUO, nav items, upload limits)
    ├── features/             # 13 independent feature module boundaries
    ├── hooks/                # Reusable React hooks (useDebounce, useDisclosure)
    ├── lib/                  # supabase/, ai/, transcription/, validations/, security/, data/
    ├── repositories/         # Data access interfaces & Supabase repository stubs
    ├── services/             # Application services
    └── types/                # Strict TypeScript domain & database types
```

---

## Local Installation & Commands

1. **Clone & install**:
   ```bash
   git clone https://github.com/PratikBhandari22398/scopeguard.git
   cd scopeguard
   npm install
   ```
2. **Environment setup**:
   ```bash
   cp .env.example .env.local
   npm run check:env
   ```
3. **Run development server**:
   ```bash
   npm run dev
   ```
4. **Run quality checks**:
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run validate:project
   npm run build
   ```

---

## Database Setup (Supabase)

1. Review the schema plan in [docs/database/database-overview.md](docs/database/database-overview.md) and [supabase/migrations/20261206000001_initial_schema.sql](supabase/migrations/20261206000001_initial_schema.sql).
2. Connect a Supabase project (local via `supabase start` or hosted Supabase) and populate `.env.local` keys.
3. Apply migrations before enabling Phase 2 persistence.

---

## Git Workflow & Collaboration

ScopeGuard uses `main` (stable), `develop` (shared integration), and short-lived `feature/*`, `fix/*`, `docs/*`, and `chore/*` branches.
See [docs/development/two-developer-workflow.md](docs/development/two-developer-workflow.md) and [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md).

---

## Documentation & Roadmap

- [Architecture Overview](docs/architecture/overview.md) & [Folder Structure](docs/architecture/folder-structure.md)
- [Development Setup](docs/development/setup.md) & [Git Workflow](docs/development/git-workflow.md)
- [Security Baseline](docs/security/security-baseline.md)
- [Roadmap](docs/roadmap.md) & [Detailed Development Roadmap](docs/development/development-roadmap.md)
