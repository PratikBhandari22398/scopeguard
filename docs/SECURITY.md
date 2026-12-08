# ScopeGuard — Security Architecture & Controls

## 1. Authentication & Session Handling

- Powered by **Supabase Auth** with HTTP-only session cookies refreshed in `src/middleware.ts` (`src/lib/supabase/middleware.ts`).
- Protected dashboard routes redirect unauthenticated users (`307` to `/login`).
- All protected API routes return `401 Unauthorized` when no valid session exists (or `503` when Supabase env vars are missing).

## 2. Multi-Tenant Isolation & Row-Level Security (RLS)

- Every organization-scoped table enforces RLS policies backed by `is_org_member(organization_id)` and `is_project_member(project_id)`.
- Migration `000007` adds `AS RESTRICTIVE` organization isolation guards across `decisions`, `scope_versions`, `scope_changes`, `scope_approvals`, `deliverables`, `acceptance_criteria`, `action_items`, and `clarification_questions`.
- Cross-organization lookups return `404` / empty results and never leak data across tenants.

## 3. Role-Based Access Control (RBAC)

- **Organization Roles**: `owner`, `admin`, `member`, `viewer`
- **Project Roles**: `lead`, `editor`, `viewer`
- `viewer` accounts are blocked at both the service layer (`403 Forbidden`) and PostgreSQL RLS policies.
- Only `owner`, `admin`, or project `lead` (`can_admin_project`) can lock scope baselines or formally approve scope changes.

## 4. Secret Management & Client Bundle Safety

- `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are strictly server-only (`assertServerRuntime()`).
- Error messages returned to browsers pass through `sanitizeGeminiErrorMessage()` so no API keys or tokens leak in responses.
- Client bundle and Git history scans confirmed zero exposed secrets.

## 5. Input, Prompt & Upload Security

- **Zod Validation**: Every API request body and query parameter is validated with Zod before reaching services.
- **Prompt Injection Defense**: Transcripts are treated as untrusted data inside delimited user prompts; Gemini outputs must pass strict JSON schemas and verbatim quote verification before persistence.
- **Upload Security**: `src/lib/security/upload.ts` enforces file extensions, MIME types, and size limits (`5 MB` transcripts, `10 MB` documents) prior to `meeting-sources` Storage upload.

## 6. Production Security Checklist

- [x] RLS enabled on all application tables
- [x] `client_approval_status` protected by database trigger
- [x] Append-only `decision_history` (`SELECT` + `INSERT` RLS only)
- [x] Server-only `GEMINI_API_KEY`
- [x] Unauthenticated API routes return `401`
