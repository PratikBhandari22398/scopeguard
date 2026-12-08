# ScopeGuard — System Architecture

This guide explains the application boundaries, runtime request path, domain modules, data layer, AI integration, security model, and deployment topology. Source code, migrations, authorization helpers, and database policies remain authoritative.

## 1. Architecture principles

- Layered responsibilities: UI → route handlers → domain services → repositories → infrastructure.
- Authorization at multiple boundaries: application checks plus PostgreSQL RLS.
- Least privilege: normal user workflows use the authenticated user's Supabase session.
- Server-only AI: Gemini credentials and provider calls never enter client bundles.
- Evidence before certainty: generated statements must be validated and grounded.
- Explicit approval: AI confidence, team review, and client approval are different states.
- Preserve history: decisions and locked scope versions must not be silently overwritten.

## 2. High-level architecture

```mermaid
flowchart TB
 subgraph B[Browser / Presentation]
  Pages[Next.js App Router pages]
  Components[React components and forms]
  Pages --> Components
 end
 subgraph N[Next.js runtime]
  Middleware[Session middleware]
  Routes[API handlers + Zod validation]
  Guards[User / organization / project guards]
  Services[Domain services]
  Repositories[Supabase repositories]
  Components --> Middleware --> Routes --> Guards --> Services --> Repositories
 end
 subgraph S[Supabase]
  Auth[Supabase Auth]
  DB[(PostgreSQL + RLS + RPCs)]
  Bucket[Private meeting-sources bucket]
  Auth -. JWT/session .-> Middleware
  Repositories --> DB
  Repositories --> Bucket
 end
 subgraph AI[AI integration]
  Provider[Server-side Gemini provider]
  Gemini[Google Gemini API]
  Services --> Provider --> Gemini
 end
```

## 3. Layer responsibilities

| Layer           | Typical location          | Responsibility                                         | Boundary                          |
| --------------- | ------------------------- | ------------------------------------------------------ | --------------------------------- |
| Presentation    | src/app/, src/components/ | Screens, forms, navigation, feedback                   | No secrets or direct Gemini calls |
| Route handlers  | src/app/api/              | HTTP parsing, auth, Zod validation, response mapping   | Do not trust client org IDs       |
| Authorization   | Auth/security helpers     | User, organization, project membership and role checks | Fail closed                       |
| Domain services | src/services/             | Business rules and workflow orchestration              | No browser dependencies           |
| Repositories    | src/repositories/         | Persistence and database mapping                       | Preserve tenant scoping and RLS   |
| AI providers    | Server-side AI modules    | Provider calls, parsing, retries and safe errors       | Never log transcript or API key   |
| Database        | supabase/migrations/      | Constraints, RLS, triggers and RPCs                    | Final tenant boundary             |

## 4. Request lifecycle

```mermaid
sequenceDiagram
 autonumber
 actor User
 participant UI as Browser UI
 participant MW as Next Middleware
 participant API as Route Handler
 participant Guard as Auth and RBAC
 participant Svc as Domain Service
 participant Repo as Repository
 participant DB as Supabase PostgreSQL
 User->>UI: Submit action
 UI->>MW: HTTP request + session cookie
 MW->>MW: Refresh / validate session
 MW->>API: Forward request
 API->>Guard: Resolve user and active organization
 Guard->>DB: Check membership under user session
 DB-->>Guard: Membership context
 Guard-->>API: Authorized context
 API->>API: Validate params and body with Zod
 API->>Svc: Invoke business operation
 Svc->>Repo: Read or write domain records
 Repo->>DB: Query / transaction / RPC
 DB-->>Repo: RLS-filtered result
 Repo-->>Svc: Typed domain data
 Svc-->>API: Result or domain error
 API-->>UI: Sanitized response
 UI-->>User: Updated state / feedback
```

## 5. Authentication and authorization

```mermaid
flowchart TD
 Request[Incoming request] --> Config{Supabase configured?}
 Config -->|No| Unavailable[Safe unavailable response]
 Config -->|Yes| Session[Resolve authenticated user]
 Session -->|No user| Login[Page redirect / API 401]
 Session -->|User found| Org[Resolve active organization membership]
 Org -->|No membership| Onboard[Onboarding / API forbidden]
 Org -->|Membership found| Scope{Project-scoped request?}
 Scope -->|No| OrgRole[Check organization role]
 Scope -->|Yes| ProjectRole[Resolve project membership and role]
 OrgRole --> Permit{Permission allowed?}
 ProjectRole --> Permit
 Permit -->|No| Deny[403 Forbidden]
 Permit -->|Yes| Service[Execute domain service]
 Service --> RLS[Database RLS enforces tenant boundary]
```

Organization roles include owner, admin, member, viewer; project roles include lead, editor, viewer. Exact permissions are defined by authorization helpers and [Security](SECURITY.md).

## 6. Domain modules and records

| Domain         | Responsibility                     | Main records                                     |
| -------------- | ---------------------------------- | ------------------------------------------------ |
| Organization   | Workspace and membership           | organizations, organization_members, invitations |
| Project        | Project lifecycle and access       | projects, project_members                        |
| Meeting        | Meeting and source ingestion       | meetings, private source objects                 |
| Extraction     | AI run and candidate requirements  | ai_extraction_runs, requirements                 |
| Evidence       | Quote and source traceability      | requirement_evidence                             |
| Review         | Human review state                 | requirement_reviews                              |
| Decision       | Decision lifecycle and audit trail | decisions, decision_history                      |
| Scope          | Baselines, changes and approvals   | scope_versions, scope_changes, scope_approvals   |
| Delivery       | Deliverables and acceptance        | deliverables, acceptance_criteria                |
| Actions        | Follow-up work                     | action_items                                     |
| Clarifications | Questions awaiting client context  | clarification_questions                          |

## 7. AI extraction boundary

```mermaid
flowchart LR
 Source[Transcript and project context] --> Normalize[Normalize, size-check and chunk]
 Normalize --> Prompt[Build constrained extraction request]
 Prompt --> Gemini[Gemini API]
 Gemini --> Parse[Parse structured response]
 Parse --> Schema{Zod schema valid?}
 Schema -->|No| Reject[Reject / retry within policy]
 Schema -->|Yes| Ground[Verify quotes against source]
 Ground --> Dedupe[Deduplicate and detect contradictions]
 Dedupe --> Save[Persist run, requirements and evidence]
 Save --> Human[Human review queue]
```

Model output is untrusted input. Validate it, verify proposed quotes against the original source, and never execute instructions embedded in a transcript. AI confidence is not evidence of approval. See [AI Pipeline](AI_PIPELINE.md).

## 8. Scope governance lifecycle

```mermaid
stateDiagram-v2
 [*] --> Draft
 Draft --> TeamReviewed: Team reviews requirements
 TeamReviewed --> LockedBaseline: Authorized role locks version
 LockedBaseline --> RequestCompared: Incoming request arrives
 RequestCompared --> Clarification: Evidence is ambiguous
 RequestCompared --> ChangeProposed: Scope delta identified
 Clarification --> ChangeProposed: Context resolves ambiguity
 ChangeProposed --> Approved: Authorized approval recorded
 ChangeProposed --> Rejected: Change declined
 Approved --> DeliveryPlanning: Delivery plan updated
 Rejected --> LockedBaseline: Existing baseline remains active
```

This is a conceptual lifecycle. Implemented transactional RPCs and database constraints determine actual allowed transitions.

## 9. Data and storage boundaries

- PostgreSQL stores normalized workspace, project, requirement, decision, scope, delivery, and action data.
- RLS limits records to the authenticated user's authorized organization/project context.
- The meeting-sources bucket is private; file operations must be authorized against the related meeting/project.
- Treat transcript text as sensitive customer data. Do not log raw transcripts, API keys, access tokens, or signed storage URLs.
- Inspect remote migration history before applying schema changes.

## 10. Deployment topology

```mermaid
flowchart TB
 Browser[User browser] --> Vercel[Vercel Next.js deployment]
 Vercel --> Auth[Supabase Auth]
 Vercel --> DB[(Supabase PostgreSQL + RLS)]
 Vercel --> Storage[Supabase private Storage]
 Vercel --> Gemini[Google Gemini API]
 Env[Encrypted hosting environment variables] -. server runtime only .-> Vercel
```

A production release requires configured environment variables, correct Supabase Auth URLs, verified migrations, deployment, and smoke tests. A Git push or local build does not prove production deployment.

## 11. Error handling

- Invalid input returns a sanitized validation response.
- Missing/invalid sessions return an authentication response.
- Insufficient role or project access is denied.
- Provider timeout, rate-limit, and invalid-output errors are normalized.
- Never return stack traces, raw transcript content, credentials, or secrets to the browser.

## 12. Related documents

- [Flow Diagrams](FLOW_DIAGRAMS.md)
- [Database Design](DATABASE.md)
- [API Reference](API_REFERENCE.md)
- [AI Pipeline](AI_PIPELINE.md)
- [Security](SECURITY.md)
- [Testing](TESTING.md)
- [Deployment](DEPLOYMENT.md)
