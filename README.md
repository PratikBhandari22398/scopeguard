# ScopeGuard

> **Your project's memory. Your scope's protection.**

ScopeGuard is an AI-assisted project scope intelligence platform for software agencies, freelancers, and delivery teams. It transforms raw client meeting transcripts into structured, evidence-grounded requirements, preserves an append-only decision log, locks approved scope baselines, and detects scope creep before unapproved work enters delivery.

**The key question:** Did we agree to this, and where is the evidence?

## Table of Contents

1. [Problem Statement & Why ScopeGuard Is Needed](#problem-statement--why-scopeguard-is-needed)
2. [Project Objectives & Target Users](#project-objectives--target-users)
3. [Major Features & Main Modules](#major-features--main-modules)
4. [Product Workflow](#product-workflow)
5. [Complete System Architecture](#complete-system-architecture)
6. [Frontend & Backend Architecture](#frontend--backend-architecture)
7. [Database & ER Diagram](#database--er-diagram)
8. [Authentication & RBAC Architecture](#authentication--rbac-architecture)
9. [AI / Gemini & Scope Intelligence Architecture](#ai--gemini--scope-intelligence-architecture)
10. [Security Architecture](#security-architecture)
11. [Visual Verification & Screenshots](#visual-verification--screenshots)
12. [Technology Stack](#technology-stack)
13. [API Overview & Testing Strategy](#api-overview--testing-strategy)
14. [Installation, Configuration & Local Development](#installation-configuration--local-development)
15. [Deployment Instructions](#deployment-instructions)
16. [Project Directory Structure](#project-directory-structure)
17. [Limitations & Future Scope](#limitations--future-scope)
18. [Documentation Index](#documentation-index)
19. [Contributing & License](#contributing--license)

See [Flow Diagrams](docs/FLOW_DIAGRAMS.md) for the full product and engineering workflow collection.

## Problem Statement & Why ScopeGuard Is Needed

Software projects rarely fail because teams cannot write code — they fail because critical agreements made in kickoff calls, sprint reviews, and follow-up emails are forgotten or interpreted differently weeks later. Without a single source of truth tying requirements and decisions back to verbatim client quotes and a locked scope baseline, teams either absorb unpaid scope creep or face tense stakeholder disputes.

## Project Objectives & Target Users

- **Objectives**: Ground every requirement and decision in verbatim source evidence; enforce a strict boundary between AI confidence, human review, and client approval; detect scope additions and contradictions against immutable baselines; keep deliverables, action items, and project briefs synchronized with live database records.
- **Target Users**: Software agencies, product consultancies, freelance technical leads, and delivery managers.

---

## Major Features & Main Modules

| Module              | Route                                                     | Capabilities                                                                                                                  |
| :------------------ | :-------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**       | `/dashboard`                                              | Live metrics (active projects, items needing review, open scope changes, open tasks) + recent activity                        |
| **Projects**        | `/projects`, `/projects/[projectId]`                      | Project directory, team member roles, archive/restore, and 9-tab workspace                                                    |
| **Meetings**        | `/meetings`, `/projects/[projectId]/meetings/[meetingId]` | Manual meeting entry, multi-format transcript upload (`.txt`, `.md`, `.vtt`, `.srt`, `.docx`, `.json`), speaker parsing       |
| **Requirements**    | `/requirements`                                           | Gemini-extracted `REQ-NNN` registry, server-backed pagination, verbatim quotes, human review (`confirm`, `reject`, `unclear`) |
| **Decisions**       | `/decisions`                                              | Manual & Gemini-extracted decisions, `proposed`/`accepted`/`rejected`/`superseded` lifecycle, append-only `decision_history`  |
| **Scope Changes**   | `/scope-changes`                                          | Immutable `scope_versions` baseline locking, Gemini delta comparison, impact certainty labels, transactional approvals        |
| **Deliverables**    | `/deliverables`                                           | Deliverables, owners, due dates, verifiable `acceptance_criteria`, automatic `progress_percent` calculation                   |
| **Action Items**    | `/action-items`                                           | Meeting-extracted & manual tasks, priorities, due dates, automatic overdue detection                                          |
| **Project Brief**   | `/project-brief`                                          | Live database-backed executive brief, timeline milestones, risks, client clarifications, Print/PDF export                     |
| **Settings & Team** | `/settings`, `/settings/profile`, `/settings/team`        | Workspace readiness, profile management, hashed-token team invitations                                                        |

---

## Product Workflow

```mermaid
flowchart LR
  Ingest["1. Capture Meeting Transcript"] --> Extract["2. Extract Requirements & Decisions (Gemini)"]
  Extract --> Verify["3. Verify Verbatim Quotes & Human Review"]
  Verify --> Lock["4. Lock Scope Baseline (v1.0)"]
  Lock --> Guard["5. Compare New Requests & Approve Scope Changes"]
  Guard --> Deliver["6. Track Deliverables, Actions & Project Brief"]
```

---

## Complete System Architecture

```mermaid
flowchart LR
  Browser["Browser (React 19 / Next.js Client)"] --> NextUI["Next.js 16 App Router UI"]
  NextUI --> Middleware["Next.js Middleware (Session Refresh)"]
  Middleware --> APIRoutes["API Route Handlers (/api/*)"]
  APIRoutes --> AuthRBAC["Auth & RBAC Guard (requireActiveOrgApiAuth)"]
  AuthRBAC --> Services["Domain Services"]
  Services --> Repos["Supabase Repositories"]
  Repos --> Postgres["Supabase PostgreSQL + RLS + RPCs"]
  Repos --> Storage["Supabase Storage (meeting-sources)"]
  Services --> GeminiProvider["Server-Only Gemini Provider (@google/genai)"]
  GeminiProvider --> GeminiAPI["Google Gemini API (GEMINI_API_KEY)"]
```

---

## Frontend & Backend Architecture

### Frontend Architecture

```mermaid
flowchart TD
  AppRouter["App Router (src/app/)"] --> Public["Public Homepage (/)"]
  AppRouter --> AuthPages["Auth Group ((auth)/login, /register, /forgot-password)"]
  AppRouter --> Onboarding["Onboarding & Invites (/onboarding, /invite/[token])"]
  AppRouter --> DashboardShell["Protected AppShell (Sidebar, Topbar, MobileNavDrawer)"]
  DashboardShell --> ServerPages["Server Pages (SSR)"]
  ServerPages --> ClientComponents["Interactive Views, Forms (RHF + Zod) & Dialogs"]
  ClientComponents --> FetchAPI["Fetch -> /api/*"]
```

### Backend Architecture

```mermaid
flowchart LR
  Handler["API Route Handler"] --> Auth["Auth Guard (401/403/503)"]
  Auth --> Zod["Zod Schema Validation (400)"]
  Zod --> Svc["Domain Service & RBAC"]
  Svc --> Repo["Supabase Repository"]
  Repo --> DB["PostgreSQL (RLS)"]
  Svc --> ErrMap["handleDomainApiError / Sanitizer"]
  ErrMap --> Handler
```

---

## Database & ER Diagram

See [docs/DATABASE.md](docs/DATABASE.md) for full column definitions, indexes, RLS policies, and RPCs.

```mermaid
erDiagram
  organizations ||--o{ organization_members : has
  organizations ||--o{ projects : owns
  projects ||--o{ project_members : assigns
  projects ||--o{ meetings : contains
  meetings ||--o{ ai_extraction_runs : runs
  ai_extraction_runs ||--o{ requirements : extracts
  requirements ||--o{ requirement_evidence : anchors
  requirements ||--o{ requirement_reviews : audits
  projects ||--o{ decisions : records
  decisions ||--o{ decision_history : logs
  projects ||--o{ scope_versions : baselines
  projects ||--o{ scope_changes : detects
  projects ||--o{ scope_approvals : logs
  projects ||--o{ deliverables : defines
  deliverables ||--o{ acceptance_criteria : verifies
  projects ||--o{ action_items : tracks
  projects ||--o{ clarification_questions : asks
```

---

## Authentication & RBAC Architecture

```mermaid
flowchart TD
  SignUp["Signup (/register)"] --> EmailVerify["Email Verification (/auth/callback)"]
  EmailVerify --> SignIn["Login (/login)"]
  SignIn --> Session["HTTP-Only Cookie Session"]
  Session --> OrgCheck{"Active Organization?"}
  OrgCheck -- No --> Onboard["/onboarding (create_organization_with_owner)"]
  OrgCheck -- Yes --> RoleCheck["Org Role (owner/admin/member/viewer) & Project Role (lead/editor/viewer)"]
  RoleCheck --> RLS["Enforced in Services & PostgreSQL RLS"]
```

---

## AI / Gemini & Scope Intelligence Architecture

### AI Extraction & Evidence Grounding

```mermaid
flowchart TD
  Transcript["Normalized Transcript"] --> Chunk["Chunking"]
  Chunk --> Gemini["Gemini Structured Output (gemini-3.5-flash-lite)"]
  Gemini --> Zod["Zod Validation"]
  Zod --> QuoteVerify["Verbatim Substring / Normalized Quote Verification"]
  QuoteVerify --> Dedup["Deduplication & Cross-Meeting Contradiction Check"]
  Dedup --> Persist["Save as pending_review (Never Auto-Approved)"]
```

### Scope Change Intelligence

```mermaid
flowchart LR
  Locked["Locked Scope Baseline (scope_versions)"] --> Compare["Compare Incoming Request / Meeting"]
  Compare --> Classify["Classify (added / modified / removed / clarification / contradiction)"]
  Classify --> Impact["Effort, Timeline, Cost & Dependency Impact + Certainty"]
  Impact --> Review["Admin/Lead Review (review_scope_change_tx)"]
  Review --> History["Immutable scope_approvals & Version History"]
```

---

## Security Architecture

- **Multi-Tenant RLS**: Enabled on every table with `is_org_member()`, `is_project_member()`, `can_write_project()`, and `can_admin_project()` plus `AS RESTRICTIVE` org isolation guards.
- **Database Trigger Guards**: `trg_requirements_protect_client_approval` prevents direct updates to `client_approval_status` outside authorized scope RPCs; `decision_history` is append-only (`SELECT` + `INSERT` RLS only).
- **Server-Only AI Secrets**: `GEMINI_API_KEY` is enforced server-only via `assertServerRuntime()` and sanitized from all error responses.
- **Upload & Input Validation**: Strict Zod schemas on every endpoint and MIME/extension/size checks (`5 MB` transcripts, `10 MB` documents) on `meeting-sources` Storage uploads.

```mermaid
flowchart TB
 subgraph FE[Presentation]
  UI[Next.js App Router / React]
  Forms[Forms, dialogs, tabs and navigation]
  UI --- Forms
 end
 subgraph APP[Application]
  MW[Session middleware]
  API[API handlers + Zod validation]
  RBAC[Organization and project authorization]
  SVC[Domain services]
  REPO[Supabase repositories]
  UI --> MW --> API --> RBAC --> SVC --> REPO
 end
 subgraph DATA[Data and integrations]
  AUTH[Supabase Auth]
  DB[(PostgreSQL + RLS + RPCs)]
  STORAGE[Private meeting-sources bucket]
  AI[Server-side Gemini provider]
  GEM[Google Gemini API]
  AUTH -. session .-> MW
  REPO --> DB
  REPO --> STORAGE
  SVC --> AI --> GEM
 end
```

### Architecture principles

1. Tenant isolation is checked by application authorization and enforced by database RLS.
2. Business rules, privileged operations, and AI credentials remain server-side.
3. Extracted claims retain traceable source evidence; quotes must not be fabricated.
4. AI confidence, human review, and stakeholder approval are separate states.
5. Decisions and approved scope versions preserve history.
6. Inputs and model output are validated before persistence.

Verified in headless Google Chrome across `1440px`, `1280px`, `768px`, `390px`, and `360px` viewports (`0` console errors, `0` horizontal overflow):

|                Desktop Homepage (`1440px`)                |                Mobile Homepage (`390px`)                |
| :-------------------------------------------------------: | :-----------------------------------------------------: |
| ![ScopeGuard Desktop Homepage](docs/assets/home-1440.png) | ![ScopeGuard Mobile Homepage](docs/assets/home-390.png) |

|                Desktop Login (`1440px`)                 |                Mobile Login (`390px`)                 |
| :-----------------------------------------------------: | :---------------------------------------------------: |
| ![ScopeGuard Desktop Login](docs/assets/login-1440.png) | ![ScopeGuard Mobile Login](docs/assets/login-390.png) |

Project scope is scattered across calls, meeting notes, messages, and documents. ScopeGuard creates one traceable workspace to capture transcripts, extract grounded requirements, track decisions, protect approved baselines, assess changes, and coordinate delivery.

## Core modules

- **Frontend**: Next.js 16.5.0 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, React Hook Form + Zod
- **Backend & Data**: Supabase (PostgreSQL, Row-Level Security, Supabase Auth, Supabase Storage)
- **AI**: Google Gemini API via `@google/genai` (`GEMINI_MODEL=gemini-3.5-flash-lite`)
- **Testing & Tooling**: Vitest, React Testing Library, ESLint, Prettier, Chrome CDP

## Trust and approval model

## API Overview & Testing Strategy

- **API Reference**: Full endpoint, auth, RBAC, and payload contracts in [docs/API_REFERENCE.md](docs/API_REFERENCE.md).
- **Testing Commands**:
  ```bash
  npm run format:check
  npm run typecheck
  npm run lint
  npm test
  npm run validate:project
  npm run build
  ```
- **Current Automated Status**: `29` test files, `124` tests passing; `next build` passing; live Gemini smoke test passing (`gemini-3.5-flash-lite`).

## Local development

## Installation, Configuration & Local Development

1. **Clone & Install**:
   ```bash
   git clone https://github.com/PratikBhandari22398/scopeguard.git
   cd scopeguard
   npm install
   cp .env.example .env.local
   ```
2. **Supabase Configuration**: Run migrations `supabase/migrations/20261206000001_initial_schema.sql` through `20261207000007_step6_hardening_and_mvp_intelligence.sql` in order, and add `http://localhost:3000/auth/callback` to Supabase Auth Redirect URLs.
3. **Gemini Configuration**: Set `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.5-flash-lite` in `.env.local` (server-only).
4. **Run Locally**:
   ```bash
   npm run check:env
   npm run dev
   ```

The app normally runs at http://localhost:3000.

## Deployment Instructions

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for complete Vercel + Supabase production setup, environment variables, and verification steps.

---

## Project Directory Structure

See [docs/PROJECT_STRUCTURE.md](docs/PROJECT_STRUCTURE.md) for the full repository tree.

## Documentation

## Limitations & Future Scope

See [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md) (Google Meet auto-join and Whisper audio transcription are intentionally deferred; authenticated multi-role browser walkthrough requires verified test accounts).

---

## Documentation Index

| Document                                                 | Description                                                   |
| :------------------------------------------------------- | :------------------------------------------------------------ |
| [Project Overview](docs/PROJECT_OVERVIEW.md)             | Product purpose, target users, use cases, and modules         |
| [System Architecture](docs/ARCHITECTURE.md)              | End-to-end architecture, request lifecycle, and RBAC          |
| [Frontend Architecture](docs/FRONTEND_ARCHITECTURE.md)   | Next.js App Router, layouts, design tokens, and components    |
| [Backend Architecture](docs/BACKEND_ARCHITECTURE.md)     | API handlers, services, repositories, and error mapping       |
| [Database Reference](docs/DATABASE.md)                   | Schema, ER diagram, indexes, RLS policies, and RPCs           |
| [API Reference](docs/API_REFERENCE.md)                   | Complete REST API endpoint and auth specification             |
| [AI Pipeline](docs/AI_PIPELINE.md)                       | Gemini extraction, grounding, deduplication, and review rules |
| [Flow Diagrams](docs/FLOW_DIAGRAMS.md)                   | 24 end-to-end Mermaid workflow diagrams                       |
| [Authentication](docs/AUTHENTICATION.md)                 | Supabase Auth, session cookies, and onboarding flow           |
| [RBAC Matrix](docs/RBAC.md)                              | Organization and project role permissions                     |
| [Security](docs/SECURITY.md)                             | Multi-tenant isolation, RLS, and secret management            |
| [User Guide](docs/USER_GUIDE.md)                         | Step-by-step product guide for teams                          |
| [Testing Guide](docs/TESTING.md)                         | Automated suite, Chrome checks, and test breakdown            |
| [Deployment Guide](docs/DEPLOYMENT.md)                   | Vercel + Supabase deployment and troubleshooting              |
| [Environment Variables](docs/ENVIRONMENT_VARIABLES.md)   | Complete `.env` specification                                 |
| [Project Structure](docs/PROJECT_STRUCTURE.md)           | Repository directory layout                                   |
| [Known Limitations](docs/KNOWN_LIMITATIONS.md)           | Deferred scope and environment constraints                    |
| [Test Accounts](docs/TEST_ACCOUNTS.md)                   | Role-wise test account template and provisioning              |
| [Final Release Audit](docs/FINAL_RELEASE_AUDIT.md)       | Release audit, migration status, and completion metrics       |
| [UI/UX & Browser Audit](docs/UI_UX_AND_BROWSER_AUDIT.md) | Responsive Chrome audit and screenshot verification           |
| [Release Report](docs/RELEASE_REPORT.md)                 | Concise release readiness summary                             |
| [Contributing](docs/CONTRIBUTING.md)                     | Development and PR guidelines                                 |

---

## Contributing & License

- **Contributing**: See [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) and [.github/CONTRIBUTING.md](.github/CONTRIBUTING.md).
- **License**: Licensed under the [MIT License](LICENSE).
