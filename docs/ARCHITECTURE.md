# ScopeGuard — System Architecture

## 1. High-Level System Architecture

```mermaid
flowchart LR
  Browser["Browser (React 19 / Next.js Client)"] --> NextApp["Next.js 16 App Router (Server + API Routes)"]
  NextApp --> AuthGuard["Session & Org Auth Guard"]
  AuthGuard --> Services["Domain Services (Projects, Meetings, Requirements, Decisions, Scope, Deliverables, Actions, Brief)"]
  Services --> Repos["Supabase Repositories"]
  Repos --> SupabaseDB["Supabase PostgreSQL + RLS + RPCs"]
  Repos --> SupabaseStorage["Supabase Storage (meeting-sources)"]
  Services --> GeminiProvider["Gemini AI Providers (@google/genai)"]
  GeminiProvider --> GeminiAPI["Google Gemini API"]
```

---

## 2. Frontend Architecture

- **App Router Layout Groups**:
  - Public landing page: `src/app/page.tsx`
  - Auth routes: `src/app/(auth)/` (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`)
  - Onboarding & Invites: `src/app/onboarding/page.tsx`, `src/app/invite/[token]/page.tsx`
  - Authenticated Dashboard Shell: `src/app/(dashboard)/` wrapped with `AppShell` (`Sidebar`, `Topbar`, `MobileNavDrawer`)
- **Design System**: Warm cream dotted canvas (`#F7F6F2`), crisp 2px charcoal borders (`#252724`), soft offset shadows, and lavender highlights (`#DCD1FA`) defined in `src/app/globals.css` and `src/components/ui/`.

---

## 3. Backend Architecture & Request Lifecycle

```mermaid
sequenceDiagram
  participant Client as Browser UI
  participant Middleware as Next.js Middleware
  participant API as API Route Handler
  participant Service as Domain Service
  participant DB as Supabase Postgres (RLS)

  Client->>Middleware: HTTP Request + Session Cookie
  Middleware->>DB: Refresh/Validate Supabase Auth Session
  Middleware-->>Client: 307 Redirect to /login (if unauthenticated page)
  Client->>API: API Request (JSON / FormData)
  API->>API: requireActiveOrgApiAuth() + Zod Validation
  API->>Service: Execute Business Logic (RBAC check)
  Service->>DB: Parameterized Query / RPC under User JWT
  DB-->>Service: RLS-Filtered Rows
  Service-->>API: Typed Domain Result
  API-->>Client: JSON Response (200/201 or 400/401/403/404)
```

---

## 4. Authentication & Authorization Flow

```mermaid
flowchart TD
  Start["Incoming Request"] --> CheckEnv{"Supabase Configured?"}
  CheckEnv -- No --> Return503["503 Service Unavailable"]
  CheckEnv -- Yes --> GetUser["supabase.auth.getUser()"]
  GetUser -- Missing --> Return401["401 Unauthorized / Redirect /login"]
  GetUser -- Valid --> LoadOrg["Load Active Organization Membership"]
  LoadOrg -- None --> RedirectOnboard["Redirect /onboarding (or 403 on API)"]
  LoadOrg -- Found --> CheckRole{"Role Permission Check"}
  CheckRole -- Viewer Write --> Return403["403 Forbidden"]
  CheckRole -- Authorized --> Execute["Execute Under RLS"]
```

---

## 5. Organization Onboarding Flow

```mermaid
flowchart TD
  UserSignIn["Authenticated User Without Org"] --> OpenOnboard["Visit /onboarding"]
  OpenOnboard --> FillForm["Enter Name, Slug, Type, Size, Purpose"]
  FillForm --> CallAPI["POST /api/organizations"]
  CallAPI --> CheckOwner{"User Already Owns Matching Slug?"}
  CheckOwner -- Yes --> Recover["Idempotent Recovery & Redirect /dashboard"]
  CheckOwner -- No --> CallRPC["RPC create_organization_with_owner"]
  CallRPC -- 23505 Slug Taken --> ShowError["409 Conflict + Suggest Available Slug"]
  CallRPC -- Success --> SetCookie["Set Active Org Cookie & Redirect /dashboard"]
```

---

## 6. Role-Based Access Control (RBAC)

```mermaid
flowchart TD
  OrgRole["Organization Role"] --> Owner["owner: Full org, team, billing, baseline lock, approvals"]
  OrgRole --> Admin["admin: Team invites, projects, baseline lock, approvals"]
  OrgRole --> Member["member: Create/edit meetings, requirements, decisions, deliverables, actions"]
  OrgRole --> Viewer["viewer: Read-only across UI & APIs (403 on mutations)"]
  ProjRole["Project Role Override"] --> Lead["lead: Project admin, baseline lock & scope approval"]
  ProjRole --> Editor["editor: Project write access"]
  ProjRole --> ProjViewer["viewer: Project read-only access"]
```

---

## 7. Error Handling & Security Boundaries

- **API Error Standardization**: `handleDomainApiError()`, `handleRequirementApiError()`, and `validationErrorResponse()` sanitize internal errors and strip potential API key fragments before returning JSON.
- **Server-Only Secrets**: `assertServerRuntime()` guards Gemini client instantiation so `GEMINI_API_KEY` never enters client bundles.
- **Database Enforcement**: PostgreSQL `SECURITY DEFINER` triggers synchronize `organization_id` and `project_id` on child records and guard `client_approval_status` against direct client/API mutation.
