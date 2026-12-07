# ScopeGuard — Full Product QA, Functional Testing & UI Audit Report

**Audit Date:** 2026-12-07  
**Auditor:** Senior QA Engineer, Full-Stack Architect, Supabase Security Auditor & UI/UX Reviewer  
**Scope:** Complete repository, architecture, API routes, Supabase migrations/RLS, Gemini integration, UI/UX, responsive layout, automated tests, and live runtime evidence (`http://localhost:3001`, Project `Demo` ID `4a6e852f-ec1b-4d02-a2f7-b7645e458f08`).

> **Strict Evidence Key Used Throughout This Report:**
>
> - **CODE VERIFIED**: Inspected directly in repository source, migrations, or config.
> - **AUTOMATED TESTED**: Verified by executing Vitest (`25` files / `110` tests), TypeScript, ESLint, Prettier, project validator, and Next.js build in this session.
> - **LIVE TESTED**: Verified against the running Next.js server (`localhost:3001`), live Gemini `gemini-3.5-flash-lite` API, remote Supabase REST endpoints, Chrome screenshots, or observed live session logs (`task-1276.log`, `task-1423.log`) plus user-confirmed Incognito checks on `Demo`.
> - **NOT VERIFIED / BLOCKED**: Not executed in an authenticated automated browser run or requires a second tenant user / privileged SQL metadata access.

---

## 1. Executive Summary

ScopeGuard has a **solid, production-oriented multi-tenant foundation across Steps 1–6**: Next.js 16 App Router, TypeScript strict typing, Zod request/response validation, Supabase Auth + SSR session enforcement, organization onboarding & team invitations, project lifecycle management, multi-format meeting transcript ingestion, private Storage scoping, and Gemini (`@google/genai` Interactions API on `gemini-3.5-flash-lite`) requirement extraction with verbatim transcript verification and immutable human review audit logging.

However, ScopeGuard is **not yet ready for full v1 production launch**:

1. **Steps 7–9 (Decision Memory, Scope Baseline/Creep Comparison, Deliverables/Action Items/Project Brief, Client Clarification Workflow)** remain UI scaffolds backed by static `DEMO_*` arrays and `501 NOT_IMPLEMENTED` endpoints.
2. **Real operational/UX defects were found during live and code QA**:
   - Mobile horizontal overflow (`375px` viewport) on the public landing page (`/`).
   - Unauthenticated `400 VALIDATION_ERROR` responses on legacy Step 1 scaffold routes (`POST /api/ai/extract-requirements`, `POST /api/ai/analyze-scope`, `POST /api/meetings/upload`) prior to checking auth.
   - `.json` transcript uploads pass app validation (`src/lib/security/upload.ts`) yet lack `'application/json'` in the `meeting-sources` bucket `allowed_mime_types` (`000005`).
   - Database trigger edge case (`trg_requirements_sync_scope`) blocks requirement edits/reviews if the source meeting is soft-deleted afterwards.
   - Stale UI copy (`Phase 1 · Initial Foundation`, `Explore Dashboard Preview`, `AI Provider Settings (OpenRouter)` in `/settings`, scaffold statuses in `DASHBOARD_NAV_ITEMS`) and missing `< 640px` mobile organization switcher.
   - Full live authenticated E2E testing of Step 5 file uploads, Step 6 `Analyze Transcript` on project `Demo`, and two-tenant cross-org isolation has **not** yet been completed in an authenticated browser session.

---

## 2. Overall Product Completion Percentage

**Overall Product Completion (Full ScopeGuard v1 Vision, Steps 1–9): `67.0%`**  
**Steps 1–6 Scope Completion (Implemented Foundation & Extraction Core): `~90%`**

### Weighted Rubric & Evidence Breakdown

| Module / Pillar                                                | Roadmap Weight | Module Completion | Weighted Earned | Evidence Basis                                                                                                                                                                           |
| -------------------------------------------------------------- | -------------: | ----------------: | --------------: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Foundation, UI Shell, Security & CI (Step 1)                |            10% |               95% |            9.5% | CODE VERIFIED + AUTOMATED TESTED + LIVE TESTED (`format`, `typecheck`, `lint`, `build`, `/api/health`, landing desktop & mobile audit)                                                   |
| 2. Auth, Multi-Tenant Orgs & Invitations (Steps 2–3)           |            15% |               90% |           13.5% | CODE VERIFIED + AUTOMATED TESTED + LIVE TESTED (user login, onboarding + grants, Dashboard Incognito clean; SMTP email dispatch unconfigured)                                            |
| 3. Core Project Management (Step 4)                            |            15% |               90% |           13.5% | CODE VERIFIED + AUTOMATED TESTED + LIVE TESTED (`Demo` project `4a6e852f-ec1b-4d02-a2f7-b7645e458f08` created; member/viewer edge cases & archive/delete not yet browser-tested)         |
| 4. Meeting Management & Transcript Ingestion (Step 5)          |            15% |               80% |           12.0% | CODE VERIFIED + AUTOMATED TESTED (CRUD, TXT/VTT/SRT/PDF/DOCX extraction, private `meeting-sources` Storage + signed URLs; Whisper audio stubbed `pending`; live UI E2E not yet run)      |
| 5. Gemini AI Requirement Extraction & Review (Step 6)          |            20% |               80% |           16.0% | CODE VERIFIED + AUTOMATED TESTED + LIVE TESTED (`smoke-gemini.ts` & live extraction on `gemini-3.5-flash-lite` passing; authenticated UI extraction & review on `Demo` not yet live-run) |
| 6. Decision Memory Engine (Step 7)                             |            10% |               10% |            1.0% | CODE VERIFIED (`decisions` table/RLS exist; `/decisions` renders `DEMO_DECISIONS`; `/api/decisions` returns `501`)                                                                       |
| 7. Scope Baseline & Creep Intelligence (Step 8)                |            10% |               10% |            1.0% | CODE VERIFIED (`scope_versions`, `scope_changes`, `scope_approvals` tables + `ScopeVersionRepository` read skeleton; UI uses `DEMO_*`, API returns `501`)                                |
| 8. Deliverables, Action Items, Brief & Clarifications (Step 9) |             5% |               10% |            0.5% | CODE VERIFIED (schema/RLS exist; pages render `DEMO_*`, project tabs show `Coming Soon · Step 9`)                                                                                        |
| **Total**                                                      |       **100%** |                 — |       **67.0%** | Weighted sum across all 8 pillars (`9.5 + 13.5 + 13.5 + 12.0 + 16.0 + 1.0 + 1.0 + 0.5`)                                                                                                  |

---

## 3. Feature-by-Feature Status Table

| Feature                                                                                                                     | Status                                  | Evidence                                                                                                                                                                                                                                  | Remaining Work                                                                                              |
| --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **A. Authentication**                                                                                                       |                                         |                                                                                                                                                                                                                                           |                                                                                                             |
| Sign up / Email Verification / Callback (`/register`, `/verify-email`, `/auth/callback`)                                    | **PASS**                                | CODE VERIFIED + LIVE TESTED (`task-1276.log` callback & email verification flow completed)                                                                                                                                                | None for core email flow                                                                                    |
| Login / Session Persistence (`/login`, middleware `proxy`)                                                                  | **PASS**                                | CODE VERIFIED + LIVE TESTED (user login + Incognito dashboard load verified; headless Chrome `/login` screenshot clean)                                                                                                                   | Optionally migrate `src/middleware.ts` to Next.js 16 `proxy.ts` convention                                  |
| Logout (`POST /api/auth/logout`, topbar Sign out)                                                                           | **PASS**                                | CODE VERIFIED + AUTOMATED TESTED (`tests/integration/auth-org-routes.test.ts` clears `sg_active_org` & Supabase cookies)                                                                                                                  | Live UI click check recommended                                                                             |
| Protected Routes & Redirects (`src/middleware.ts`, `DashboardLayout`)                                                       | **PASS**                                | LIVE TESTED (`/projects/4a6e852f...` & `/onboarding` return `307` -> `/login?next=...` unauthenticated)                                                                                                                                   | None                                                                                                        |
| Unauthorized API Requests (`requireApiAuth`, `requireActiveOrgApiAuth`)                                                     | **PARTIAL**                             | LIVE TESTED (`/api/projects/...` -> `401`), **but** legacy `/api/ai/extract-requirements` returned `400 VALIDATION_ERROR` unauthenticated                                                                                                 | Add `requireActiveOrgApiAuth()` or remove/retire Step 1 `501` stubs                                         |
| Expired Session Handling                                                                                                    | **PASS**                                | CODE VERIFIED (`supabase.auth.getUser()` revalidates JWT on every request; `middleware.ts` redirects unauthenticated users)                                                                                                               | Live expired-cookie test                                                                                    |
| **B. Organization**                                                                                                         |                                         |                                                                                                                                                                                                                                           |                                                                                                             |
| Organization Creation & `23505` Idempotent Recovery (`POST /api/organizations`)                                             | **PASS**                                | CODE VERIFIED + AUTOMATED TESTED (`organization-onboarding.test.ts`, `onboarding-ui.test.tsx`) + LIVE TESTED                                                                                                                              | Add live UI collision test with 2 users                                                                     |
| Workspace Membership Loading & Error Guard (`session.ts`, `MembershipLookupErrorPanel`)                                     | **PASS**                                | LIVE TESTED (caught remote `42501` in `task-1423.log`; dashboard opens cleanly after grants fixed)                                                                                                                                        | None                                                                                                        |
| Organization Switcher (`POST /api/organizations/switch`)                                                                    | **PARTIAL**                             | CODE VERIFIED (`topbar.tsx` validates membership server-side); hidden below `sm` (`< 640px`) in mobile drawer                                                                                                                             | Add org switcher to `MobileNavDrawer`                                                                       |
| Team Member Management (`/settings/team`, `/api/organizations/members*`)                                                    | **PASS**                                | CODE VERIFIED + AUTOMATED TESTED (`organization-service.test.ts`: role changes, owner protection, self-edit block)                                                                                                                        | Live browser test of role change & removal                                                                  |
| Invitations (`/api/organizations/invitations*`, `/invite/[token]`)                                                          | **PARTIAL**                             | CODE VERIFIED + AUTOMATED TESTED (SHA-256 hashed 7-day tokens, transactional `accept_organization_invitation` RPC); `emailDelivered=false` (no SMTP/service email dispatch)                                                               | Configure transactional email provider or document manual link sharing                                      |
| **C. Projects**                                                                                                             |                                         |                                                                                                                                                                                                                                           |                                                                                                             |
| Create Project (`POST /api/projects`, `CreateProjectDialog`)                                                                | **PASS**                                | AUTOMATED TESTED + LIVE TESTED (`Demo` project `4a6e852f-ec1b-4d02-a2f7-b7645e458f08` created)                                                                                                                                            | Investigate earlier transient `POST /api/projects 500` in `task-1423.log` (`L1119`) during grant transition |
| Projects Listing, Search, Filter, Sort, Pagination, Grid/List (`/projects`)                                                 | **PASS**                                | CODE VERIFIED + AUTOMATED TESTED (`project-routes.test.ts`, `projects-view.tsx`) + LIVE TESTED (`GET /projects` `200`, `GET /api/projects` `200`)                                                                                         | Live interactive search/filter/pagination test                                                              |
| Project Detail Workspace & Overview (`/projects/[projectId]`)                                                               | **PARTIAL**                             | CODE VERIFIED + AUTOMATED TESTED; Overview & Settings tabs implemented, Decisions/Scope Changes/Deliverables/Action Items/Brief show `Coming Soon`                                                                                        | Implement Steps 7–9 modules                                                                                 |
| Edit Project, Status Transitions, Archive/Restore, Safe Delete                                                              | **PASS**                                | CODE VERIFIED + AUTOMATED TESTED (`project-service.test.ts`, `project-routes.test.ts` — blocks delete when dependent history exists)                                                                                                      | Live browser QA of edit, archive, restore                                                                   |
| Project Owner & Team Member Assignment (`/api/projects/[id]/members`)                                                       | **PASS**                                | CODE VERIFIED + AUTOMATED TESTED (`project-service.test.ts`, `trg_projects_assign_initial_lead`)                                                                                                                                          | Live browser test with second org member                                                                    |
| **D. Meetings**                                                                                                             |                                         |                                                                                                                                                                                                                                           |                                                                                                             |
| Meeting CRUD & Filters (`/meetings`, `ProjectMeetingsTab`, `/api/meetings/[id]`)                                            | **PARTIAL**                             | CODE VERIFIED + AUTOMATED TESTED (`meeting-service.test.ts`, `meeting-routes.test.ts`); not yet live browser-tested on `Demo`                                                                                                             | Live browser CRUD test in `Demo` project                                                                    |
| Transcript Paste & Validation (`POST /api/meetings/[id]/transcript`)                                                        | **PARTIAL**                             | CODE VERIFIED + AUTOMATED TESTED (20-char minimum, BOM/newline normalization, speaker & timestamp parsing); not yet live browser-tested                                                                                                   | Live browser paste + empty/short validation check                                                           |
| Multi-Format File Upload (`.txt`, `.md`, `.vtt`, `.srt`, `.pdf`, `.docx`, `.json`)                                          | **PARTIAL**                             | CODE VERIFIED + AUTOMATED TESTED (`unpdf`, `mammoth`, magic-byte signature validation, private `meeting-sources` Storage + signed URLs); `.json` missing from `storage.buckets.allowed_mime_types` (`000005`); not yet live-tested        | Add `'application/json'` to Storage bucket config & run live PDF/DOCX/VTT upload test                       |
| Transcript Viewer (Search, Highlight, Jump, Copy, Source Download)                                                          | **PARTIAL**                             | CODE VERIFIED + AUTOMATED TESTED (`transcript-viewer.tsx`); not yet live browser-tested                                                                                                                                                   | Live browser test of search, copy & signed download                                                         |
| Audio Upload & Transcription (`.mp3`, `.wav`, `.m4a`, `.webm`)                                                              | **PARTIAL**                             | CODE VERIFIED (`FileStorageService` stores audio cleanly as `pending`; `WhisperTranscriptionAdapter` is an unconfigured interface stub)                                                                                                   | Implement Whisper integration in future step                                                                |
| **E. AI Requirement Extraction (Step 6)**                                                                                   |                                         |                                                                                                                                                                                                                                           |                                                                                                             |
| Gemini Interactions API & Config (`GEMINI_MODEL=gemini-3.5-flash-lite`)                                                     | **PASS**                                | CODE VERIFIED + AUTOMATED TESTED (`gemini-provider.test.ts`) + LIVE TESTED (`npx tsx scripts/smoke-gemini.ts` `PASSED`, `1744ms`, `1128` tokens)                                                                                          | None                                                                                                        |
| Transcript Chunking, Zod Schema Validation, Timeout & Backoff Retries                                                       | **PASS**                                | CODE VERIFIED + AUTOMATED TESTED (`requirement-extraction.test.ts`, `gemini-provider.test.ts`)                                                                                                                                            | None                                                                                                        |
| Extraction via UI (`POST /api/meetings/[id]/analyze`, `MeetingAnalysisPanel`)                                               | **BLOCKED (Live UI)**                   | CODE VERIFIED + AUTOMATED TESTED (`requirement-routes.test.ts`, `requirement-ui.test.tsx`); **not yet live browser-tested** on `Demo`                                                                                                     | Create meeting in `Demo`, click Analyze Transcript live                                                     |
| Verbatim Evidence Verification & Speaker/Timestamp Preservation                                                             | **PASS (Pipeline) / BLOCKED (Live DB)** | LIVE TESTED in-memory with `gemini-3.5-flash-lite` (all quotes `exactSubstringInTranscript: true`, speakers & timestamps preserved) + AUTOMATED TESTED; UI DB persistence not yet live-tested                                             | Verify persisted rows in `Demo` project UI & Supabase                                                       |
| Duplicate Extraction & Cross-Meeting Contradiction Detection                                                                | **PARTIAL**                             | CODE VERIFIED + AUTOMATED TESTED (`idx_requirements_project_dedupe_unique`, `idx_requirement_evidence_unique_quote`, `input_hash` reuse); cross-meeting contradiction omits `'proposed'` vs `'rejected'`, non-atomic `23505` batch insert | Re-run live extraction twice in UI; align `'proposed'` vs `'rejected'` across runs                          |
| Rate Limiting (`checkRateLimit`)                                                                                            | **PARTIAL**                             | CODE VERIFIED (`src/lib/security/rate-limit.ts`: 10 req/min/org+user); in-memory `Map` resets across serverless instances/restarts                                                                                                        | Replace with Redis/Upstash or DB rate limiting before multi-instance prod                                   |
| **F. Requirements Management**                                                                                              |                                         |                                                                                                                                                                                                                                           |                                                                                                             |
| Project Requirements Tab & Global `/requirements` Directory                                                                 | **PARTIAL**                             | CODE VERIFIED + AUTOMATED TESTED (`requirement-routes.test.ts`, `requirement-ui.test.tsx`); `/requirements` loads max `100` client-side without pagination controls; not yet live-tested                                                  | Add server-side pagination UI on `/requirements`; live UI check                                             |
| Requirement Editing & Immutable Original AI Snapshot                                                                        | **PARTIAL**                             | CODE VERIFIED + AUTOMATED TESTED (`trg_requirements_sync_scope` preserves `original_ai_title/description/payload`); fails if `source_meeting_id` was soft-deleted                                                                         | Fix `sync_requirement_scope` soft-deleted meeting check; live UI test                                       |
| Human Review (`confirm`, `reject`, `mark_unclear`), `requirement_reviews` History & Client Approval Isolation               | **PARTIAL**                             | CODE VERIFIED + AUTOMATED TESTED (`client_approval_status` stays `'draft'`, append-only `requirement_reviews` table); not yet live browser-tested                                                                                         | Run live confirm/reject/mark_unclear on `Demo`                                                              |
| **G. Scope Intelligence (Steps 7–9)**                                                                                       |                                         |                                                                                                                                                                                                                                           |                                                                                                             |
| Decision Memory (`/decisions`, `/api/decisions`)                                                                            | **NOT IMPLEMENTED**                     | CODE VERIFIED (`decisions` schema exists; UI renders `DEMO_DECISIONS`, API returns `501`)                                                                                                                                                 | Implement Step 7                                                                                            |
| Scope Baseline, Creep Detection & Scope Change Comparison (`/scope-changes`, `/api/scope-changes`, `/api/ai/analyze-scope`) | **NOT IMPLEMENTED**                     | CODE VERIFIED (`scope_versions`, `scope_changes`, `scope_approvals` schema + `ScopeVersionRepository` read only; API returns `501`, UI renders `DEMO_*`)                                                                                  | Implement Step 8                                                                                            |
| Deliverables, Acceptance Criteria, Action Items, Project Brief, Clarifications                                              | **NOT IMPLEMENTED**                     | CODE VERIFIED (tables/RLS exist in `000001`/`000002`; UI views render `DEMO_*`, project tabs show `Coming Soon · Step 9`)                                                                                                                 | Implement Step 9                                                                                            |

---

## 4. API Audit

### Implemented & Auth-Enforced API Endpoints (Verified via Code + Automated Tests)

- **Health**: `GET /api/health` (`200`, boolean `readiness` flags only, zero secrets — **LIVE TESTED**).
- **Auth & Profile**:
  - `POST /api/auth/logout` (`200`, clears cookies)
  - `GET`, `PATCH /api/profile` (`requireApiAuth` + Zod validation)
- **Organizations**:
  - `GET`, `POST /api/organizations` (`requireApiAuth`, `createOrganizationSchema`, idempotent recovery + `23505` -> `409 SLUG_TAKEN`, sets `sg_active_org` cookie)
  - `POST /api/organizations/switch` (`requireApiAuth`, verifies server-side membership before setting cookie)
  - `GET /api/organizations/members`, `PATCH`, `DELETE /api/organizations/members/[memberId]` (`owner`/`admin` checks, self-role/owner protections)
  - `GET`, `POST /api/organizations/invitations`, `DELETE /api/organizations/invitations/[invitationId]`, `POST .../resend`, `POST .../accept`
- **Projects**:
  - `GET`, `POST /api/projects` (`requireActiveOrgApiAuth`, Zod schemas, search/status/sort/pagination)
  - `GET`, `PATCH`, `DELETE /api/projects/[projectId]` (transition validation, archive/restore, safe delete guard returning `409` if history exists)
  - `GET`, `POST`, `DELETE /api/projects/[projectId]/members` (`lead`/`editor`/`viewer` assignments)
- **Meetings & Sources**:
  - `GET`, `POST /api/projects/[projectId]/meetings`
  - `GET`, `PATCH`, `DELETE /api/meetings/[meetingId]`
  - `GET`, `POST /api/meetings/[meetingId]/transcript` (paste + retry extraction)
  - `GET`, `POST /api/meetings/[meetingId]/sources` (`multipart/form-data` upload -> Storage -> parse + short-lived signed URL generation)
- **Requirements & Gemini Extraction**:
  - `GET /api/requirements`, `GET /api/projects/[projectId]/requirements`
  - `GET`, `PATCH /api/requirements/[requirementId]`
  - `POST /api/requirements/[requirementId]/review`
  - `GET /api/requirements/[requirementId]/evidence`
  - `GET`, `POST /api/meetings/[meetingId]/analyze` (rate-limited `10/min`, `input_hash` reuse, `forceRerun`)

### Unimplemented Legacy Scaffold Routes (`501 NOT_IMPLEMENTED`)

- `GET`, `POST /api/meetings` -> `501`
- `POST /api/meetings/upload` -> `501` (**no auth check before validation**)
- `POST /api/ai/extract-requirements` -> `501` (**LIVE TESTED**: returned `400 VALIDATION_ERROR` unauthenticated instead of `401`)
- `POST /api/ai/analyze-scope` -> `501` (**no auth check before validation**)
- `GET`, `POST /api/decisions` -> `501` (**LIVE TESTED** unauthenticated)
- `GET`, `POST /api/scope-changes` -> `501`

### API Gaps Found

- Unauthenticated scaffold routes (`/api/ai/extract-requirements`, `/api/ai/analyze-scope`, `/api/meetings/upload`) validate input (`400`) before auth (`401`).
- In-memory rate limiter (`src/lib/security/rate-limit.ts`) on `POST /api/meetings/[meetingId]/analyze` is single-process only.
- `GET /api/requirements` and `RequirementsView` lack end-to-end pagination controls when organization requirements exceed `100` rows.

---

## 5. Database and RLS Audit

### Schema & Migrations Audited (`000001` – `000006`)

- **Core Tables**: `profiles`, `organizations`, `organization_members`, `organization_invitations`, `projects`, `project_members`, `project_sources`, `meetings`, `ai_extraction_runs`, `requirements`, `requirement_evidence`, `requirement_reviews` (+ Steps 7–9 tables `decisions`, `deliverables`, `acceptance_criteria`, `action_items`, `scope_versions`, `scope_changes`, `scope_approvals`, `clarification_questions`).
- **Remote Verification Status**:
  - Anonymous PostgREST check confirmed all core tables exist remotely and block `anon` access (`HTTP 401` / `42501 permission denied`).
  - User's prior manual inspection confirmed RLS enabled, RLS policies, 6 Step 6 triggers, unique/lookup indexes, and foreign keys on `ai_extraction_runs`, `requirements`, `requirement_evidence`, and `requirement_reviews`.
  - **Remote grant history observed**: Initially remote `authenticated` lacked table-level `GRANT`s (`42501 permission denied for table organization_members` logged in `task-1423.log` L285–297), which the user resolved, unblocking onboarding and `Demo` project creation.

### Database & Trigger Findings

1. **RLS & Cross-Org Isolation (CODE VERIFIED)**:
   - Permissive + restrictive (`AS RESTRICTIVE`) policies require both `is_org_member(organization_id)` and `is_project_member(project_id)` / `can_write_project(project_id)` / `can_admin_project(project_id)`.
   - `requirement_reviews` has `SELECT` and `INSERT` policies only (no `UPDATE`/`DELETE`), enforcing append-only audit history at the DB layer.
   - Scope sync triggers (`sync_meeting_consistency`, `sync_project_source_org`, `sync_ai_extraction_run_scope`, `sync_requirement_scope`, `sync_requirement_evidence_scope`, `sync_requirement_review_scope`) validate parent relationships and overwrite child `organization_id` / `project_id` server-side to prevent cross-tenant spoofing.
   - **Not live-tested**: Two-organization cross-tenant isolation in live browser/API requires a second user account in a second organization.
2. **Soft-Deleted Meeting Trigger Conflict (`000006` L256–266)**:
   - `sync_requirement_scope()` checks `m.deleted_at is null` on `BEFORE INSERT OR UPDATE`. Soft-deleting a meeting after requirements were extracted will block subsequent `UPDATE` operations (confirm/reject/edit) on those requirements.
3. **Storage Bucket (`000005`)**:
   - `meeting-sources` bucket is private (`public = false`) with scoped `<orgId>/<projectId>/<meetingId>/...` path validation (`storage_object_can_access`).
   - `'application/json'` is missing from `storage.buckets.allowed_mime_types` (`000005` L301–317), conflicting with `.json` allowance in `APP_CONFIG.uploadLimits`.
4. **Sequential Code & Concurrent Batch Race (`000001` L233 + `requirement.repository.ts`)**:
   - `unique (project_id, code)` is not partial (`where deleted_at is null`), so if a requirement were soft-deleted, `maxCodeNum + 1` could collide on `REQ-NNN`; concurrent extractions across meetings in one project can also race on `REQ-NNN` or `idx_requirements_project_dedupe_unique` without `ON CONFLICT`.
5. **Minor TS vs SQL RBAC Edge Mismatch**:
   - `RequirementService` / `MeetingService` / `ProjectService` grant edit permission to `projectOwnerId` / `createdBy` even if explicitly downgraded to `'viewer'` in `project_members`, whereas SQL `can_write_project()` (`000002` L152–178) restricts `pm.role = 'viewer'`. DB RLS safely enforces the stricter rule.

---

## 6. Security Vulnerabilities & Risks

| Severity           | Finding                                                                                                                                    | Status / Evidence                                                                                                                                           | Recommended Remediation                                                                              |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| **Medium**         | **Unauthenticated validation on Step 1 `501` endpoints** (`/api/ai/extract-requirements`, `/api/ai/analyze-scope`, `/api/meetings/upload`) | **LIVE TESTED** (`POST /api/ai/extract-requirements` returned `400` without session)                                                                        | Add `requireActiveOrgApiAuth()` guard at top of each route or decommission unused Step 1 stubs       |
| **Medium**         | **No DB-level guard locking `client_approval_status`**                                                                                     | **CODE VERIFIED** (`requirements_update_guard` lets any project editor update columns if using Supabase SDK directly)                                       | Add column-level trigger/RPC restriction when implementing Step 7 client approval workflows          |
| **Medium**         | **Single-process in-memory rate limiter** (`src/lib/security/rate-limit.ts`)                                                               | **CODE VERIFIED** (resets on restart / per instance for Gemini `/analyze`)                                                                                  | Move rate limiting to distributed store (Redis/Upstash or Postgres table) before multi-instance prod |
| **Low**            | **Role `viewer` UI button visibility mismatch on global `/requirements`**                                                                  | **CODE VERIFIED** (`src/app/(dashboard)/requirements/page.tsx` L72 sets `canWrite = orgRole !== 'viewer'` without per-project `project_members` role check) | Resolve per-project write capability or handle `403` cleanly (RLS blocks writes already)             |
| **Verified Clean** | **Gemini API Key & Supabase Admin Key Isolation**                                                                                          | **AUTOMATED TESTED + LIVE TESTED** (`assertServerRuntime`, `0` matches in `.next/static/`, clean `/api/health` booleans, clean server logs)                 | Maintain current discipline                                                                          |
| **Verified Clean** | **Upload MIME + Magic-Byte Signature + Path Traversal Protection**                                                                         | **CODE VERIFIED + AUTOMATED TESTED** (`src/lib/security/upload.ts`, `file-storage.service.ts`)                                                              | Fix `.json` bucket MIME mismatch                                                                     |

---

## 7. UI/UX Audit

### Strengths (Verified Across Auth, Onboarding, Projects, Meetings, Requirements)

- **Color & Brand Integrity**: Warm editorial palette (`#F7F6F2` canvas, `#FFFFFF` surface, `#F2F0E9` ivory, `#252724` charcoal, `#858B70` muted olive, `#DCE2D5` sage, `#C98268` terracotta) verified with **zero** disallowed generic blue/navy/cyan/indigo/sky/neon classes across `src/`.
- **Accessibility**: Skip-to-main-content link (`layout.tsx`), semantic landmarks (`<main>`, `<nav aria-label>`), `:focus-visible` `2px` solid charcoal outline (`globals.css`), `aria-invalid`, `role="alert"`, native `<dialog>.showModal()` with Escape & backdrop dismissal (`dialog.tsx`).
- **Feedback States**: Reusable `LoadingState`, `ErrorState`, `EmptyState`, inline validation messages, confirmation prompts before destructive actions.
- **Hydration Verification**: User confirmed Chrome Incognito renders Dashboard cleanly without hydration errors. (Extension attributes `bis_skin_checked`, `bis_register`, and `M_ID` stack traces in dev logs come solely from Chrome extension injection.)

### UI/UX Issues Found

1. **Stale Phase 1 / OpenRouter Copy on Live Surfaces**:
   - [src/app/page.tsx](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/app/page.tsx#L49-L61): Hero still displays `Phase 1 · Initial Foundation` and `Explore Dashboard Preview`.
   - [src/app/(dashboard)/settings/page.tsx](<file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/app/(dashboard)/settings/page.tsx#L31-L120>): Settings shows `AI Provider Settings (OpenRouter)` instead of active Google Gemini (`GEMINI_MODEL`) status.
   - [src/config/app.config.ts](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/config/app.config.ts#L40-L108): `DASHBOARD_NAV_ITEMS` still marks `Dashboard`, `Projects`, and `Settings` as `status: 'scaffolded'`.
2. **Legacy Unused Dialog Component**: [src/components/meetings/upload-transcript-dialog.tsx](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/components/meetings/upload-transcript-dialog.tsx) still contains Phase 1 `DEMO_PROJECTS` preview code.
3. **Hydration-Sensitive Default Timestamp in `CreateMeetingDialog`** ([src/components/meetings/create-meeting-dialog.tsx](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/components/meetings/create-meeting-dialog.tsx#L110)): Calls `toDatetimeLocalValue(new Date().toISOString())` during render/SSR while dialog is closed, risking timezone/minute mismatch between server and browser.
4. **Pagination Missing on Global `/requirements` Page**: [RequirementsView](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/components/requirements/requirements-view.tsx) loads initial `100` items and filters client-side with no pagination controls (unlike `ProjectRequirementsTab`).

---

## 8. Responsive Design Audit

- **Desktop (`1280x800`, LIVE TESTED `/` & `/login`)**: Clean editorial proportions, balanced spacing, crisp contrast, zero clipping ([qa-home-desktop.png](file:///home/vardhaman/.gemini/antigravity/brain/59b0fe54-4af2-4d8b-a8c5-6a531c6c4257/scratch/qa-home-desktop.png), [login-live.png](file:///home/vardhaman/.gemini/antigravity/brain/59b0fe54-4af2-4d8b-a8c5-6a531c6c4257/scratch/login-live.png)).
- **Mobile (`375x812`, LIVE TESTED `/`) — FAIL / OVERFLOW BUG FOUND**:
  - In [qa-home-mobile.png](file:///home/vardhaman/.gemini/antigravity/brain/59b0fe54-4af2-4d8b-a8c5-6a531c6c4257/scratch/qa-home-mobile.png), the `/` landing header (`ScopeGuard` + `Sign in` + `Open Workspace` buttons) exceeds `375px` width, pushing the `Open Workspace` button, hero `<h1>`, and hero `<p>` off the right viewport edge.
- **Mobile Dashboard Navigation (`< 640px` / `< 1024px`, CODE VERIFIED)**:
  - `MobileNavDrawer` ([mobile-nav-drawer.tsx](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/components/layout/mobile-nav-drawer.tsx#L79)) only checks exact `pathname === item.href` instead of `pathname.startsWith(...)` like desktop `Sidebar`, so nested routes (`/projects/[id]`) lose active highlighting on mobile.
  - `Topbar` ([topbar.tsx](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/components/layout/topbar.tsx#L91-L115)) hides the org switcher and org badge below `sm` (`640px`), leaving multi-org mobile users without an organization switcher inside `MobileNavDrawer`.

---

## 9. Automated Test Results

Executed fresh in this session (`npm run format:check && npm run typecheck && npm run lint && npm test && npm run validate:project && npm run build`):

| Check                             | Result   | Exact Details                                                                                              |
| --------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------- |
| `npm run format:check`            | **PASS** | `All matched files use Prettier code style!`                                                               |
| `npm run typecheck`               | **PASS** | `tsc --noEmit` exited `0`                                                                                  |
| `npm run lint`                    | **PASS** | `eslint .` exited `0` (`0` errors; 1 warning: unused `RequirementCategorySlug` in `requirements-view.tsx`) |
| `npm test` (Vitest)               | **PASS** | **25 test files passed (25), 110 tests passed (110)**, `0` failed, `0` skipped                             |
| `npm run validate:project`        | **PASS** | `ScopeGuard project validation passed.`                                                                    |
| `npm run build`                   | **PASS** | Next.js 16.5.0 compiled cleanly (`21/21` static pages + all dynamic API/app routes)                        |
| `npx tsx scripts/smoke-gemini.ts` | **PASS** | Live Gemini `gemini-3.5-flash-lite`, `1744ms`, `1128` tokens, `2` requirements extracted                   |

### Missing Automated Test Coverage Identified

- No Playwright browser E2E tests yet (`tests/e2e/README.md` only) covering real Supabase cookie sessions across `/onboarding` -> `/projects` -> `/meetings` -> `/requirements`.
- No automated regression test yet for `sync_requirement_scope` when `source_meeting_id` is soft-deleted, nor concurrent `persistExtractedBatch` `23505` handling.
- No test verifying `.json` upload end-to-end against Storage MIME policy.

---

## 10. Live Browser & Server Test Results

- **User-Verified Live Flows (Incognito Chrome + `task-1423.log`)**:
  - Login + session persistence: **PASS**
  - Organization onboarding + membership loading after Supabase grants fix: **PASS**
  - Dashboard load in Incognito with zero hydration errors: **PASS**
  - Project `Demo` (`4a6e852f-ec1b-4d02-a2f7-b7645e458f08`) created & visible on `/projects`: **PASS** (note: `task-1423.log` showed earlier `POST /api/projects 500` during the permission-grant fix window before `Demo` appeared)
- **Agent-Verified Live Checks (`localhost:3001`, headless Chrome & `curl`)**:
  - `GET /projects/4a6e852f-ec1b-4d02-a2f7-b7645e458f08` (unauth) -> `307` redirect to `/login` (**PASS**)
  - `GET /api/projects/4a6e852f-ec1b-4d02-a2f7-b7645e458f08` (unauth) -> `401 UNAUTHORIZED` (**PASS**)
  - `GET /api/decisions` -> `501 NOT_IMPLEMENTED` (**PASS — expected scaffold**)
  - `POST /api/ai/extract-requirements` (unauth `{}`) -> `400 VALIDATION_ERROR` (**FAIL — missing auth guard**)
  - Headless Chrome `/` desktop (`1280x800`) -> **PASS** ([qa-home-desktop.png](file:///home/vardhaman/.gemini/antigravity/brain/59b0fe54-4af2-4d8b-a8c5-6a531c6c4257/scratch/qa-home-desktop.png))
  - Headless Chrome `/` mobile (`375x812`) -> **FAIL** horizontal overflow ([qa-home-mobile.png](file:///home/vardhaman/.gemini/antigravity/brain/59b0fe54-4af2-4d8b-a8c5-6a531c6c4257/scratch/qa-home-mobile.png))
- **Blocked Live Browser Flows (No Authenticated Browser Session in CLI)**:
  - Creating/editing a meeting, uploading `.txt`/`.vtt`/`.srt`/`.pdf`/`.docx` to `meeting-sources`, and generating a signed download URL in `Demo`
  - Clicking **Analyze Transcript** in the `Demo` meeting UI and inspecting persisted requirements/evidence quotes/speakers/timestamps in Supabase
  - Testing Confirm / Reject / Mark Unclear + Review History live in UI
  - Two-organization cross-tenant isolation & `viewer` read-only enforcement live

---

## 11. Bugs Found — Severity Triage

### Critical

_None open at this time_ (the Step 3 onboarding `23505` + silent `42501` redirect-loop bug was fixed and verified prior to this audit).

### High

1. **Steps 7–9 Core Scope Intelligence Modules Unimplemented** (`/decisions`, `/scope-changes`, `/deliverables`, `/action-items`, `/project-brief` render `DEMO_*` static data; API routes return `501`).
2. **`sync_requirement_scope` Trigger Blocks Edits After Source Meeting Soft-Delete** ([20261206000006_ai_requirement_extraction.sql](file:///home/vardhaman/Downloads/pratik-project/scopeguard/supabase/migrations/20261206000006_ai_requirement_extraction.sql#L256-L266)): `BEFORE UPDATE` rejects requirement updates if `source_meeting_id` has `deleted_at IS NOT NULL`.
3. **Mobile (`375px`) Horizontal Overflow on `/` Landing Page** ([src/app/page.tsx](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/app/page.tsx#L17-L70)): Verified visually in [qa-home-mobile.png](file:///home/vardhaman/.gemini/antigravity/brain/59b0fe54-4af2-4d8b-a8c5-6a531c6c4257/scratch/qa-home-mobile.png).

### Medium

4. **Unauthenticated `400` Before Auth on Legacy Step 1 `501` Endpoints** (`/api/ai/extract-requirements`, `/api/ai/analyze-scope`, `/api/meetings/upload`).
5. **`.json` Transcript MIME Type Omitted from `meeting-sources` Storage Bucket** ([20261206000005_meeting_management_and_transcript_ingestion.sql](file:///home/vardhaman/Downloads/pratik-project/scopeguard/supabase/migrations/20261206000005_meeting_management_and_transcript_ingestion.sql#L301-L317)).
6. **Non-Atomic Concurrent Dedupe / Sequential `REQ-NNN` Code Collision Risk** in [`persistExtractedBatch`](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/repositories/requirements/requirement.repository.ts#L856-L952), plus cross-meeting contradiction check omitting `'proposed'` vs `'rejected'`.
7. **In-Memory Rate Limiter Not Multi-Instance Safe** ([rate-limit.ts](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/lib/security/rate-limit.ts)) & **No `client_approval_status` DB Trigger Guard** yet.
8. **Missing Mobile Org Switcher & Nested Active Nav State** in `MobileNavDrawer` ([mobile-nav-drawer.tsx](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/components/layout/mobile-nav-drawer.tsx#L79)).
9. **Missing Pagination on Global `/requirements` Page** ([requirements-view.tsx](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/components/requirements/requirements-view.tsx)) beyond 100 items.

### Low

10. **Stale UI Copy**: `/settings` shows OpenRouter card instead of Google Gemini ([settings/page.tsx](<file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/app/(dashboard)/settings/page.tsx#L106>)); `/` shows `Phase 1 · Initial Foundation` ([page.tsx](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/app/page.tsx#L49)); `app.config.ts` marks `Dashboard`/`Projects`/`Settings` as `scaffolded`.
11. **Hydration-Sensitive Render Timestamp** in closed `CreateMeetingDialog` ([create-meeting-dialog.tsx](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/components/meetings/create-meeting-dialog.tsx#L110)).
12. **1 ESLint Warning**: Unused type import `RequirementCategorySlug` in [requirements-view.tsx](file:///home/vardhaman/Downloads/pratik-project/scopeguard/src/components/requirements/requirements-view.tsx#L20), plus unused legacy `UploadTranscriptDialog` referencing `DEMO_PROJECTS`.

---

## 12. Missing Features

- **Step 7 — Decision Memory Engine**: Real extraction/classification of decisions, rationales, decision status (`active`, `superseded`, `revoked`), linking decisions to meetings & requirements, replacing `/decisions` `DEMO_DECISIONS` and `501` `/api/decisions`.
- **Step 8 — Scope Baseline & Scope Creep Intelligence**: Creating/locking immutable `scope_versions`, comparing incoming meeting requirements/requests against active baseline (`scope_changes`), impact estimation, and formal client/stakeholder approval workflows (`scope_approvals`, `client_approval_status` updates).
- **Step 9 — Deliverables, Action Items, Project Brief & Clarification Generator**: Real Supabase persistence for `deliverables`, `acceptance_criteria`, `action_items`, `clarification_questions`, and exportable living Project Brief.
- **Audio Transcription & Transactional Email**: Live Whisper transcription adapter activation (`WHISPER_API_URL`/`KEY`), live Google Meet ingestion, and automated invitation email delivery (`SMTP` / email provider).
- **Automated Browser E2E Suite**: Playwright tests replacing `tests/e2e/README.md`.

---

## 13. Production Readiness Checklist

- [x] `npm run format:check`, `typecheck`, `lint`, `validate:project`, `build` all pass
- [x] All `110` unit & integration tests pass (`25` files)
- [x] `GEMINI_MODEL=gemini-3.5-flash-lite` verified live with `smoke-gemini.ts`
- [x] Server-only secret isolation verified (`.next/static/` clean, zero client key exposure)
- [x] Login, onboarding, DB grants, Dashboard, and `Demo` project creation verified live
- [ ] Live authenticated E2E test of Step 5 file upload (`meeting-sources`) + Step 6 `Analyze Transcript` + Review actions in `Demo` project
- [ ] Live two-organization cross-tenant RLS isolation & `viewer` role test
- [ ] Fix `sync_requirement_scope` soft-deleted meeting edge case & `.json` bucket MIME mismatch
- [ ] Fix mobile (`375px`) overflow on `/` & mobile org switcher
- [ ] Add auth check or retire Step 1 `501` scaffold routes (`/api/ai/*`, `/api/meetings/upload`)
- [ ] Distributed rate limiting & transactional invite email / audio transcription (if required at launch)
- [ ] Complete Steps 7–9 (Decisions, Scope Baseline/Creep, Deliverables/Action Items/Project Brief)

---

## 14. Recommended Implementation Roadmap

### P0 — Security & Data Integrity

1. Fix `sync_requirement_scope()` (`000006`) so updating requirements whose `source_meeting_id` was later soft-deleted checks project ownership without failing on `m.deleted_at is null`.
2. Add `requireActiveOrgApiAuth()` to (or remove) legacy `501` routes (`/api/ai/extract-requirements`, `/api/ai/analyze-scope`, `/api/meetings/upload`).
3. Harden `persistExtractedBatch()` against concurrent `23505` / `REQ-NNN` races and align `'proposed'` vs `'rejected'` cross-meeting contradiction detection.
4. Execute live authenticated QA on `Demo` (`4a6e852f-ec1b-4d02-a2f7-b7645e458f08`) for Meetings + Step 6 Gemini extraction + Confirm/Reject/Unclear + 2-user cross-org isolation.

### P1 — Core Functionality

5. **Step 7**: Implement Decision Memory Engine (`decisions` persistence, timeline/ledger, decision linking, live `/api/decisions`).
6. **Step 8**: Implement Scope Baseline versioning (`scope_versions` lock), Scope Change detection & AI comparison (`scope_changes`), and formal `client_approval_status` / `scope_approvals` flow with DB trigger guard.
7. **Step 9**: Implement Deliverables, Acceptance Criteria, Action Items, Clarification Questions, and Living Project Brief persistence.
8. Add `'application/json'` to `meeting-sources` Storage bucket `allowed_mime_types` (or restrict `.json` consistently) and add pagination to `/requirements`.

### P2 — Intelligence & Workflow Improvements

9. Replace single-instance in-memory rate limiter with Redis/Upstash or Postgres-backed throttling.
10. Connect Whisper audio transcription pipeline (`WHISPER_API_URL`/`KEY`) for uploaded `.mp3`/`.wav`/`.m4a`/`.webm` files.
11. Connect transactional email delivery for organization invitations & verification reminders.
12. Add Playwright E2E test suite covering Auth -> Onboarding -> Projects -> Meetings -> Requirements -> Decisions -> Scope Changes.

### P3 — UI Polish & Enhancements

13. Fix `375px` mobile header & hero overflow on `/`, add org switcher and prefix-matching active states to `MobileNavDrawer`.
14. Update stale copy (`/settings` Gemini card instead of OpenRouter, `/` hero badge & CTA text, `DASHBOARD_NAV_ITEMS` status flags), remove unused `UploadTranscriptDialog` & ESLint unused import warning, and avoid SSR `new Date()` in closed `CreateMeetingDialog`.
