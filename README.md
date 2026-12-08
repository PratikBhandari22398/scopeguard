# ScopeGuard

> **Your project's memory. Your scope's protection.**

ScopeGuard helps software agencies, freelancers, and project teams turn client conversations into clear, verified requirements, preserve important decisions, and protect approved scope baselines from scope creep.

---

## Problem & Solution

- **The Problem**: Critical scope agreements get buried in meeting calls, emails, and scattered notes. Teams absorb unpaid work or face client disputes when nobody can prove what was agreed.
- **The Solution**: ScopeGuard ingests meeting transcripts, extracts grounded requirements and decisions with verbatim speaker quotes, enforces a strict separation between **AI Confidence**, **Human Review**, and **Client Approval**, and compares new incoming requests against locked scope baselines.

---

## Core Features

- **Multi-Tenant Organizations & RBAC**: Workspace onboarding, team invitations, organization switching, and role permissions (`owner`, `admin`, `member`, `viewer`; project `lead`, `editor`, `viewer`).
- **Projects & Meetings**: Full project lifecycle, manual meeting creation, and multi-format transcript upload (`.txt`, `.md`, `.vtt`, `.srt`, `.docx`, `.json`).
- **Gemini AI Requirement & Evidence Extraction**: Server-side extraction via `@google/genai` (`GEMINI_MODEL=gemini-3.5-flash-lite`) with verbatim quote verification, speaker/timestamp references, deduplication, and cross-meeting contradiction detection.
- **Decision Log**: Record or extract project decisions with `proposed` → `accepted` / `rejected` / `superseded` lifecycle and append-only `decision_history`.
- **Scope Baselines & Change Intelligence**: Lock immutable `scope_versions`, compare incoming requests against the active baseline, inspect effort/timeline/cost/dependency impact with certainty labels (`measured`, `estimated`, `unknown`), and record approvals via `scope_approvals`.
- **Deliverables & Acceptance Criteria**: Track deliverables, owners, due dates, and interactive acceptance criteria with automatic progress calculation.
- **Action Items**: Extract follow-ups from meeting transcripts or manage them manually with priority and overdue indicators.
- **Living Project Brief & Clarifications**: Dynamically generated database-backed brief with client clarification tracking and print/PDF export.

---

## Visual Verification & Screenshots

Headless Chrome CDP screenshots (`home-1440.png`, `home-390.png`, `login-1440.png`, `login-390.png`) were captured and verified across `1440px`, `1280px`, `768px`, `390px`, and `360px` viewports with zero horizontal overflow and zero console/network errors. See [UI_UX_AND_BROWSER_AUDIT.md](docs/UI_UX_AND_BROWSER_AUDIT.md).

---

## Technology Stack

- **Framework**: Next.js 16.5.0 (App Router, Turbopack), React 19, TypeScript (strict mode)
- **Styling & UI**: Tailwind CSS v4, Lucide icons, React Hook Form + Zod
- **Database, Auth & Storage**: Supabase (PostgreSQL, Row-Level Security, Supabase Auth, Supabase Storage)
- **AI**: Google Gemini API via `@google/genai` (server-side only)
- **Testing**: Vitest, React Testing Library, Chrome CDP verification

---

## Architecture Overview

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/DATABASE.md](docs/DATABASE.md) for full architecture and ER diagrams.

- **Presentation**: Next.js App Router pages (`src/app/`) and client components (`src/components/`)
- **API Layer**: Authenticated Route Handlers (`src/app/api/`) enforcing Zod validation and `requireActiveOrgApiAuth()`
- **Services & Repositories**: Domain services (`src/services/`) and Supabase repositories (`src/repositories/`)
- **Database Security**: PostgreSQL RLS + `SECURITY DEFINER` RPCs (`create_organization_with_owner`, `accept_organization_invitation`, `lock_scope_version_with_approval`, `review_scope_change_tx`)

---

## Installation & Local Development

### Prerequisites

- Node.js `>= 20` and `npm`
- A Supabase project with migrations `000001`–`000007` applied
- A Google Gemini API key

### Setup

```bash
git clone https://github.com/PratikBhandari22398/scopeguard.git
cd scopeguard
npm install
cp .env.example .env.local
```

Configure `.env.local`:

| Variable                               | Required     | Scope       | Description                                                            |
| :------------------------------------- | :----------- | :---------- | :--------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`                  | Yes          | Public      | App origin (e.g., `http://localhost:3000`)                             |
| `NEXT_PUBLIC_SUPABASE_URL`             | Yes          | Public      | Supabase project URL                                                   |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes          | Public      | Supabase publishable/anon key                                          |
| `GEMINI_API_KEY`                       | Yes (for AI) | Server-only | Google Gemini API key                                                  |
| `GEMINI_MODEL`                         | Optional     | Server-only | Defaults to `gemini-2.5-flash` (verified with `gemini-3.5-flash-lite`) |
| `SUPABASE_SERVICE_ROLE_KEY`            | Optional     | Server-only | Required only for automated admin/email dispatch                       |

Run locally:

```bash
npm run dev
```

---

## Testing & Verification

```bash
npm run format:check
npm run typecheck
npm run lint
npm test
npm run validate:project
npm run build
npx tsx scripts/smoke-gemini.ts
```

See [docs/TESTING.md](docs/TESTING.md) for detailed test coverage and browser verification instructions.

---

## Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for step-by-step Vercel + Supabase deployment instructions.

---

## Security & Contributing

- **Security**: Multi-tenant RLS isolation, server-only AI keys, DB-level protection on `client_approval_status`, upload MIME/size enforcement, and strict Zod input validation. See [docs/SECURITY.md](docs/SECURITY.md).
- **Contributing**: See [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md).
