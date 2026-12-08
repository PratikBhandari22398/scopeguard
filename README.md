# ScopeGuard

> **Your project's memory. Your scope's protection.**

ScopeGuard is an AI-powered project scope intelligence workspace for software agencies, freelancers, consultants, and delivery teams. It turns client conversations into traceable requirements, preserves decisions, and compares new requests against an approved scope baseline.

**The key question:** Did we agree to this, and where is the evidence?

## Product workflow

```mermaid
flowchart TD
 A[Create workspace] --> B[Create project]
 B --> C[Add meeting and transcript]
 C --> D[Validate and store source]
 D --> E[Gemini extracts requirements and evidence]
 E --> F[Human reviews extracted items]
 F --> G[Record decisions and clarifications]
 G --> H[Prepare and lock approved scope baseline]
 H --> I[Compare incoming client request]
 I --> J{Scope change?}
 J -->|No| K[Record clarification / existing scope]
 J -->|Yes| L[Assess effort, time, cost and dependencies]
 L --> M[Authorized review and approval]
 K --> N[Refresh living project brief]
 M --> O[Update deliverables and action items]
 O --> N
```

See [Flow Diagrams](docs/FLOW_DIAGRAMS.md) for the full product and engineering workflow collection.

## System architecture

Browser requests pass through authenticated Next.js route handlers, validation and authorization, domain services, and Supabase repositories. PostgreSQL RLS is the final tenant boundary. Gemini is called only from server-side code.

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

## Problem and solution

Project scope is scattered across calls, meeting notes, messages, and documents. ScopeGuard creates one traceable workspace to capture transcripts, extract grounded requirements, track decisions, protect approved baselines, assess changes, and coordinate delivery.

## Core modules

| Module | Responsibility |
|---|---|
| Organizations and access | Workspace onboarding, invitations, organization and project roles |
| Projects | Project lifecycle and membership |
| Meetings | Meeting records and transcript/source ingestion |
| Requirements and evidence | Structured requirements, source quotes, speaker/time context, review |
| Decisions | Decision lifecycle and history |
| Scope baselines and changes | Approved snapshots, comparison, impact and approval |
| Deliverables | Owners, due dates, acceptance criteria and progress |
| Action items | Follow-ups, priorities, owners and overdue work |
| Project brief | Aggregated project context and clarification questions |

## Trust and approval model

AI confidence is a model estimate, not proof. Evidence status describes whether a quote is grounded in the source. Human review is a team decision. Client/stakeholder approval must be explicit and is never inferred from AI output.

## Technology stack

- Next.js App Router, React, TypeScript strict mode
- Tailwind CSS, Lucide icons, React Hook Form, Zod
- Next.js Route Handlers, domain services and repositories
- Supabase Auth, PostgreSQL, Row-Level Security and Storage
- Google Gemini through server-side @google/genai
- Vitest, React Testing Library, project validation and browser checks
- Vercel deployment target

## Local development

Prerequisites: Node.js 20+, npm, a Supabase project, and a Gemini API key for AI analysis.

```bash
git clone https://github.com/PratikBhandari22398/scopeguard.git
cd scopeguard
npm install
cp .env.example .env.local
npm run dev
```

The app normally runs at http://localhost:3000.

## Environment variables

| Variable | Required | Exposure | Purpose |
|---|---|---|---|
| NEXT_PUBLIC_APP_URL | Yes | Public | Application origin |
| NEXT_PUBLIC_SUPABASE_URL | Yes | Public | Supabase project URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Yes | Public | Publishable/anon key |
| GEMINI_API_KEY | For AI | Server-only | Gemini API key |
| GEMINI_MODEL | Optional | Server-only | Verified model setting: gemini-3.5-flash-lite |
| SUPABASE_SERVICE_ROLE_KEY | Only for separately required admin workflows | Highly privileged, server-only | Never expose in browser code |

Never commit .env.local or prefix server secrets with NEXT_PUBLIC_. Do not paste credentials into source control or chat.

## Database and migrations

Schema changes are versioned in supabase/migrations/ through 20261207000007. Inspect remote migration history before applying changes; do not blindly rerun migrations already applied. See [Database Design](docs/DATABASE.md).

## Quality checks

```bash
npm run format:check
npm run typecheck
npm run lint
npm test
npm run validate:project
npm run build
```

The recorded release audit reports these checks passing (29 test files / 124 tests at that audit). See [Testing](docs/TESTING.md) and [Final Release Audit](docs/FINAL_RELEASE_AUDIT.md) for scope and outstanding manual verification.

## Deployment

Vercel is the intended application host; Supabase provides auth, database, and storage. Configure production environment variables in Vercel, verify Supabase Auth redirect URLs and migration state, deploy the intended branch, then run production smoke tests. Follow [Deployment Guide](docs/DEPLOYMENT.md). A Git push or local build does not itself prove production deployment.

## Documentation

| Document | Contents |
|---|---|
| [Project Overview](docs/PROJECT_OVERVIEW.md) | Goals, target users and modules |
| [System Architecture](docs/ARCHITECTURE.md) | Layers, request lifecycle, auth and RBAC |
| [Flow Diagrams](docs/FLOW_DIAGRAMS.md) | Product and engineering Mermaid diagrams |
| [Database](docs/DATABASE.md) | Schema, relationships and tenancy |
| [API Reference](docs/API_REFERENCE.md) | Route inventory and access rules |
| [AI Pipeline](docs/AI_PIPELINE.md) | Extraction, grounding and review |
| [Security](docs/SECURITY.md) | RLS, secrets, uploads and threat boundaries |
| [User Guide](docs/USER_GUIDE.md) | Workspace and project workflows |
| [Testing](docs/TESTING.md) | Automated and browser verification |
| [Deployment](docs/DEPLOYMENT.md) | Supabase and Vercel procedure |
| [Test Accounts](docs/TEST_ACCOUNTS.md) | Local/staging test-account guidance |
| [Final Release Audit](docs/FINAL_RELEASE_AUDIT.md) | Verification status and limitations |
| [Release Report](docs/RELEASE_REPORT.md) | Release summary |

## Current boundaries

- Google Meet auto-join and live capture are deferred; current ingestion uses user-provided transcripts and source files.
- Automatic audio transcription is deferred.
- AI suggestions do not replace contracts or explicit stakeholder approval.
- Authenticated end-to-end verification of every role and all workflows remains a manual release checklist item where verified test accounts are unavailable.
- Production deployment must be verified separately from repository and local test status.

Repository: https://github.com/PratikBhandari22398/scopeguard