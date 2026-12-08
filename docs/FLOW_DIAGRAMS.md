# ScopeGuard — Complete Workflow & Flow Diagrams

This document contains 24 end-to-end Mermaid flow diagrams reflecting the actual implemented ScopeGuard architecture, routes, services, and Supabase PostgreSQL RLS/RPC workflows.

---

## 1. Complete Application Workflow

```mermaid
flowchart TD
  Start["User Visits ScopeGuard"] --> Auth["Register / Sign In via Supabase Auth"]
  Auth --> Onboard["Create or Join Organization"]
  Onboard --> Project["Create Project Workspace"]
  Project --> Meeting["Add Meeting & Transcript"]
  Meeting --> AI["Gemini Requirement, Decision & Action Extraction"]
  AI --> Review["Human Review & Evidence Verification"]
  Review --> Baseline["Admin Locks Scope Baseline"]
  Baseline --> ScopeCheck["Compare New Requests for Scope Changes"]
  ScopeCheck --> Brief["Track Deliverables, Actions & Living Project Brief"]
```

End-to-end lifecycle from user signup through protected scope delivery.

---

## 2. User Registration Workflow

```mermaid
flowchart TD
  Start["Open /register"] --> Fill["Enter Full Name, Work Email, Password"]
  Fill --> Validate{"Zod Client Validation Passes?"}
  Validate -- No --> ShowErrors["Show Field Validation Errors"]
  Validate -- Yes --> SupaSignUp["supabase.auth.signUp()"]
  SupaSignUp -- Error --> ShowAuthErr["Display Sanitized Auth Error"]
  SupaSignUp -- Success --> VerifyNotice["Redirect to /verify-email"]
```

Registration validates inputs with Zod and creates a Supabase Auth user with email verification redirect to `/auth/callback`.

---

## 3. Email Verification Workflow

```mermaid
flowchart TD
  Inbox["User Clicks Verification Link in Email"] --> Callback["GET /auth/callback?code=..."]
  Callback --> Exchange["supabase.auth.exchangeCodeForSession(code)"]
  Exchange -- Invalid/Expired --> ErrPage["Redirect /login?error=auth_callback_failed"]
  Exchange -- Valid --> CheckOrg{"User Has Organization?"}
  CheckOrg -- No --> Onboarding["Redirect /onboarding"]
  CheckOrg -- Yes --> Dashboard["Redirect /dashboard"]
```

The PKCE callback exchanges the authorization code for an HTTP-only session cookie and routes the user to onboarding or their dashboard.

---

## 4. Workspace Onboarding Workflow

```mermaid
flowchart TD
  Start["Authenticated User on /onboarding"] --> Input["Submit Org Name, Slug, Type, Size, Purpose"]
  Input --> PostOrg["POST /api/organizations"]
  PostOrg --> CheckExisting{"User Already Owns Slug?"}
  CheckExisting -- Yes --> Recover["Idempotent Recovery of Existing Org"]
  CheckExisting -- No --> RPC["RPC create_organization_with_owner"]
  RPC -- 23505 Taken --> Conflict["409 Conflict + Suggest Available Slug"]
  RPC -- Success --> SetCookie["Set Active Org Cookie"]
  Recover --> SetCookie
  SetCookie --> Done["Redirect /dashboard"]
```

Idempotent onboarding prevents duplicate-slug dead ends when a prior attempt succeeded before redirect.

---

## 5. Organization Invitation Workflow

```mermaid
flowchart TD
  Admin["Owner/Admin Opens /settings/team"] --> CreateInv["POST /api/organizations/invitations"]
  CreateInv --> HashToken["Generate Token & Store SHA-256 Hash"]
  HashToken --> ShareLink["Return /invite/[token] Link (or Send Email if SMTP Configured)"]
  ShareLink --> Invitee["Invitee Opens /invite/[token]"]
  Invitee --> AcceptRPC["RPC accept_organization_invitation(raw_token_hash)"]
  AcceptRPC --> MemberAdded["Add Row to organization_members & Set Active Org"]
```

Invitation tokens are stored hashed in PostgreSQL and redeemed atomically via `accept_organization_invitation`.

---

## 6. Login and Authentication Workflow

```mermaid
flowchart TD
  Start["Open /login"] --> Submit["Submit Email & Password"]
  Submit --> SignIn["supabase.auth.signInWithPassword()"]
  SignIn -- Invalid --> ErrMsg["Display Invalid Credentials Error"]
  SignIn -- Valid --> Middleware["Next.js Middleware Refreshes Session Cookie"]
  Middleware --> ResolveCtx["getServerAuthContext()"]
  ResolveCtx -- No Org --> GoOnboard["Redirect /onboarding"]
  ResolveCtx -- Active Org --> GoDash["Redirect /dashboard"]
```

Every dashboard and API request validates the Supabase JWT session on the server.

---

## 7. Role-Based Authorization Workflow

```mermaid
flowchart TD
  Req["Incoming API Request"] --> Guard["requireActiveOrgApiAuth()"]
  Guard -- Unauthenticated --> R401["401 Unauthorized"]
  Guard -- No Active Org --> R403Org["403 Forbidden"]
  Guard -- Valid --> CheckRole{"Mutation or Admin Action?"}
  CheckRole -- Viewer Mutation --> R403Viewer["403 Forbidden (Read-Only Viewer)"]
  CheckRole -- Member Locks/Approves Scope --> R403Admin["403 Forbidden (Admin/Lead Required)"]
  CheckRole -- Permitted --> RLS["Execute Under PostgreSQL RLS"]
```

Authorization is enforced identically in domain services and PostgreSQL RLS helpers (`can_write_project`, `can_admin_project`).

---

## 8. Project Creation Workflow

```mermaid
flowchart TD
  Start["Click Create Project on /projects"] --> Form["Fill Name, Client, Type, Priority, Deadline"]
  Form --> PostProj["POST /api/projects"]
  PostProj --> CheckRole{"Role != viewer?"}
  CheckRole -- No --> R403["403 Forbidden"]
  CheckRole -- Yes --> InsertProj["Insert into public.projects + Trigger Syncs Org"]
  InsertProj --> AddLead["Add Creator as Project Lead in project_members"]
  AddLead --> Done["201 Created -> Open /projects/[projectId]"]
```

Every new project automatically assigns the creator as `lead` in `project_members` inside the active organization.

---

## 9. Project Membership Workflow

```mermaid
flowchart TD
  Admin["Org Owner/Admin or Project Lead"] --> OpenSettings["Open Project -> Settings -> Members"]
  OpenSettings --> SelectUser["Select Org Member & Role (lead / editor / viewer)"]
  SelectUser --> PostMem["POST /api/projects/[projectId]/members"]
  PostMem --> VerifyOrg{"Target User in Same Organization?"}
  VerifyOrg -- No --> R400["400 / 404 Reject Cross-Org User"]
  VerifyOrg -- Yes --> Upsert["Upsert project_members Row"]
  Upsert --> Done["Updated Project Access Applied"]
```

Project memberships can override or scope permissions within the organization while blocking cross-tenant users.

---

## 10. Meeting Creation Workflow

```mermaid
flowchart TD
  Start["Open Project -> Meetings Tab -> Add Meeting"] --> ChooseMode{"Paste Transcript or Upload File?"}
  ChooseMode -- Paste --> PostJSON["POST /api/projects/[projectId]/meetings"]
  ChooseMode -- File --> PostUpload["Upload via /sources or /api/meetings/upload"]
  PostJSON --> Parse["Normalize Speakers & Timestamps"]
  PostUpload --> Parse
  Parse --> SaveMeeting["Insert public.meetings (status: completed / pending)"]
  SaveMeeting --> Done["Meeting Ready on /projects/[projectId]/meetings/[meetingId]"]
```

Supports manual meeting metadata, pasted transcripts, and multi-format transcript/document uploads.

---

## 11. Transcript Upload Workflow

```mermaid
flowchart TD
  File["User Selects .txt, .md, .vtt, .srt, .docx, or .json"] --> Validate["Validate Extension, MIME Type & Size Limit"]
  Validate -- Invalid --> R400["400 Validation Error"]
  Validate -- Valid --> Storage["Upload Binary to Supabase Storage (meeting-sources)"]
  Storage --> Extract["Extract Plain Text (mammoth / parser)"]
  Extract --> Hash["Compute Transcript SHA-256 Hash"]
  Hash --> Save["Persist meeting_sources & Update meetings.transcript_text"]
```

Files are stored in a private Supabase Storage bucket scoped by organization and project IDs.

---

## 12. Gemini AI Requirement Extraction Workflow

```mermaid
flowchart TD
  Click["Click Analyze Transcript"] --> PostAnalyze["POST /api/meetings/[meetingId]/analyze"]
  PostAnalyze --> CheckRun{"Completed Run Exists for Hash & Not Forced?"}
  CheckRun -- Yes --> Reuse["Return Cached Run Summary"]
  CheckRun -- No --> LockRun["Insert ai_extraction_runs (status: processing)"]
  LockRun --> Chunk["Split Transcript into Chunks"]
  Chunk --> CallGemini["GeminiRequirementProvider (@google/genai)"]
  CallGemini --> ValidateZod["Validate Structured JSON via Zod"]
  ValidateZod --> Ground["Verify Quotes, Deduplicate & Detect Contradictions"]
  Ground --> Complete["Persist requirements & Mark Run completed"]
```

A partial unique index (`idx_ai_extraction_runs_one_active`) prevents concurrent duplicate runs on the same meeting.

---

## 13. Evidence Verification Workflow

```mermaid
flowchart TD
  Quote["Extracted Quote from Gemini"] --> Exact{"Exact Substring in Transcript?"}
  Exact -- Yes --> Verified["evidence_availability = verified"]
  Exact -- No --> Norm{"Normalized Whitespace Match?"}
  Norm -- Yes --> Partial["evidence_availability = partial"]
  Norm -- No --> Drop["Reject Unverified Quote / Flag Missing Evidence"]
  Verified --> Persist["Insert requirement_evidence (idx_requirement_evidence_unique_quote)"]
  Partial --> Persist
```

Only transcript-grounded quotes are persisted to `requirement_evidence`, preserving speaker and timestamp metadata.

---

## 14. Requirement Human-Review Workflow

```mermaid
flowchart TD
  Req["Extracted Requirement (human_review_status = pending_review)"] --> Reviewer["Human Reviewer Opens /requirements"]
  Reviewer --> Action{"Choose Review Action"}
  Action -- Confirm --> Confirm["human_review_status = approved, status = confirmed"]
  Action -- Reject --> Reject["human_review_status = rejected"]
  Action -- Mark Unclear --> Unclear["status = unclear"]
  Confirm --> Audit["Insert Immutable requirement_reviews Row"]
  Reject --> Audit
  Unclear --> Audit
```

Human review never alters `client_approval_status`, which remains protected until formal scope approval.

---

## 15. Decision Management Workflow

```mermaid
flowchart TD
  Start["Open Decisions Tab or /decisions"] --> Source{"Manual Entry or Gemini Extraction?"}
  Source -- Manual --> PostDec["POST /api/projects/[projectId]/decisions"]
  Source -- Gemini --> ExtractDec["POST /api/projects/[projectId]/decisions/extract"]
  PostDec --> Proposed["Saved as lifecycle_status = proposed"]
  ExtractDec --> Proposed
  Proposed --> Transition["PATCH /api/decisions/[decisionId] (Accept / Reject / Supersede / Reopen)"]
  Transition --> History["Append Row to Immutable decision_history"]
```

Every decision state change appends an immutable record to `decision_history` (`SELECT` + `INSERT` RLS only).

---

## 16. Scope Baseline Creation and Locking Workflow

```mermaid
flowchart TD
  Admin["Org Owner/Admin or Project Lead"] --> ClickLock["Click Lock Approved Scope"]
  ClickLock --> PostVer["POST /api/projects/[projectId]/scope-versions"]
  PostVer --> BuildSnap["Capture Requirements, Accepted Decisions & Deliverables Snapshot"]
  BuildSnap --> RPC["RPC lock_scope_version_with_approval()"]
  RPC --> InsertVer["Insert Immutable scope_versions (is_baseline = true)"]
  InsertVer --> InsertApp["Insert scope_approvals + Set client_approval_status = approved"]
```

Only `lock_scope_version_with_approval` (and `review_scope_change_tx`) can set `client_approval_status` on requirements.

---

## 17. Scope Change Detection Workflow

```mermaid
flowchart TD
  Start["Open Scope Changes Tab or /scope-changes"] --> Input["Provide Request Text / Meeting / Unbaselined Requirements"]
  Input --> PostCompare["POST /api/ai/analyze-scope"]
  PostCompare --> CheckBase{"Active Locked Baseline Exists?"}
  CheckBase -- No --> R400["400 NO_ACTIVE_BASELINE"]
  CheckBase -- Yes --> CallGemini["GeminiScopeComparisonProvider"]
  CallGemini --> Classify["Classify: added / modified / removed / clarification / contradiction"]
  Classify --> Save["Save scope_changes with Impact Certainty (measured / estimated / unknown)"]
```

Scope comparisons explain why each item deviates from the locked baseline and never fabricate certainty labels.

---

## 18. Scope Change Approval Workflow

```mermaid
flowchart TD
  Open["Select Pending Scope Change"] --> Action{"Reviewer Decision"}
  Action -- Approve --> CheckAdmin{"can_admin_project()?"}
  CheckAdmin -- No --> R403["403 Forbidden"]
  CheckAdmin -- Yes --> RPC["RPC review_scope_change_tx(approved)"]
  Action -- Reject / Clarify --> RPC2["RPC review_scope_change_tx(rejected / pending_review)"]
  RPC --> LogApp["Insert scope_approvals & Sync Target Requirement client_approval_status"]
  RPC2 --> LogApp
```

Approving or rejecting a scope change atomically records an entry in `scope_approvals`.

---

## 19. Deliverable and Acceptance Criteria Workflow

```mermaid
flowchart TD
  Start["Create Deliverable (Title, Owner, Due Date, Criteria)"] --> SaveDel["POST /api/projects/[projectId]/deliverables"]
  SaveDel --> ToggleAC["Toggle Acceptance Criterion Checkbox"]
  ToggleAC --> PatchDel["PATCH /api/deliverables/[deliverableId]"]
  PatchDel --> Recalc["Recalculate progress_percent = round(met / total * 100)"]
  Recalc --> Persist["Update acceptance_criteria & deliverables.progress_percent"]
```

Database `progress_percent` stays automatically synchronized with verified acceptance criteria.

---

## 20. Action Item Lifecycle

```mermaid
stateDiagram-v2
  [*] --> open
  open --> in_progress
  open --> blocked
  in_progress --> blocked
  in_progress --> completed
  blocked --> in_progress
  completed --> [*]
```

Action items can be extracted from meeting transcripts or created manually and flag `isOverdue` automatically when past `due_date` while not `completed`.

---

## 21. Dynamic Project Brief Generation

```mermaid
flowchart LR
  Reqs["Requirements"] --> BriefSvc["ProjectBriefService.generateDynamicBrief()"]
  Base["Active Scope Baseline & Approvals"] --> BriefSvc
  Decs["Decisions"] --> BriefSvc
  Dels["Deliverables"] --> BriefSvc
  Acts["Action Items"] --> BriefSvc
  Clars["Clarification Questions"] --> BriefSvc
  BriefSvc --> Render["Living Project Brief UI & Print/PDF View"]
```

Generates a real-time executive summary, objectives, timeline milestones, risks, and client clarification Q&A directly from live PostgreSQL records.

---

## 22. Error Handling Workflow

```mermaid
flowchart TD
  Throw["Error Thrown in Service or Provider"] --> IsDomain{"DomainServiceError?"}
  IsDomain -- Yes --> MapCode["Return Exact HTTP Status (400/403/404/409)"]
  IsDomain -- No --> IsGemini{"GeminiProviderError / ZodError?"}
  IsGemini -- Yes --> MapAI["Return 400 / 422 / 502 / 503"]
  IsGemini -- No --> Map500["Return 500 INTERNAL_ERROR"]
  MapCode --> Sanitize["sanitizeGeminiErrorMessage() Strips Secrets"]
  MapAI --> Sanitize
  Map500 --> Sanitize
  Sanitize --> JSON["Send Safe JSON Error Envelope"]
```

No raw stack traces, database internals, or API keys are exposed to browser clients.

---

## 23. Database Request Lifecycle

```mermaid
sequenceDiagram
  participant Svc as Domain Service
  participant Repo as Supabase Repository
  participant PG as PostgreSQL (RLS)
  participant Trg as Scope Sync Trigger

  Svc->>Repo: Call Typed Repository Method
  Repo->>PG: Execute Query with User JWT
  PG->>PG: Enforce RLS (is_org_member / can_write_project)
  PG->>Trg: Fire BEFORE INSERT/UPDATE Scope Trigger
  Trg-->>PG: Validate & Sync organization_id / project_id
  PG-->>Repo: Return Typed Rows
  Repo-->>Svc: Return Mapped Domain Objects
```

Database triggers guarantee `organization_id` and `project_id` consistency even if a client omits or alters scope fields.

---

## 24. Production Deployment Workflow

```mermaid
flowchart TD
  Code["Commit Verified Changes to Branch"] --> Checks["Run format:check, typecheck, lint, test, validate:project, build"]
  Checks --> Push["git push origin feat/mvp-steps-7-9-and-hardening"]
  Push --> Supa["Verify Remote Supabase Migrations 000001-000007"]
  Supa --> Vercel["Deploy via Vercel Git Integration or CLI"]
  Vercel --> Smoke["Verify /api/health, /, /login & Authenticated Flow"]
```

Production deployments pair Vercel Next.js serverless hosting with remote Supabase PostgreSQL, Auth, and Storage.
