# ScopeGuard API Contracts

## 1. `GET /api/health`

- **Purpose**: Service liveness and environment configuration readiness check (never leaks secret values).
- **Method**: `GET`
- **Request**: None
- **Response (`200 OK`)**:
  ```json
  {
    "status": "ok",
    "service": "ScopeGuard",
    "version": "0.1.0",
    "timestamp": "2026-12-06T00:00:00.000Z",
    "implementationStatus": "implemented",
    "readiness": {
      "supabaseConfigured": false,
      "supabaseAdminConfigured": false,
      "openRouterConfigured": false,
      "whisperConfigured": false,
      "appUrlConfigured": false
    }
  }
  ```
- **Validation**: None
- **Authentication**: Public
- **Errors**: `500` on unexpected runtime failure
- **Status**: **Implemented**

---

## 2. `GET /api/projects`

- **Purpose**: List projects belonging to the authenticated user's active organization with search, status filtering, sorting, and pagination.
- **Method**: `GET`
- **Request**: Query parameters (`search`, `status`, `sortBy` = `updated_at` | `created_at` | `expected_deadline`, `page`, `pageSize`, `includeArchived`).
- **Response (`200 OK`)**: `{ "items": Project[], "total": number, "page": number, "pageSize": number, "totalPages": number }`.
- **Validation**: `projectListQuerySchema` (Zod).
- **Authentication**: Required (`requireActiveOrgApiAuth` — Supabase Auth session + active org membership).
- **Errors**: `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `503 Service Unavailable` (if Supabase is not configured).
- **Status**: **Implemented (Step 4)**.

---

## 3. `POST /api/projects`

- **Purpose**: Create a new project inside the user's active organization and assign initial project lead/members.
- **Method**: `POST`
- **Request**:
  ```json
  {
    "name": "Northstar Client Portal",
    "clientName": "Northstar Logistics",
    "clientContactEmail": "pm@northstar.example",
    "description": "Optional summary",
    "projectType": "web_app",
    "status": "planning",
    "priority": "high",
    "startDate": "2026-12-10",
    "expectedDeadline": "2027-03-15",
    "estimatedBudget": 45000,
    "currency": "USD",
    "ownerUserId": "<org-member-uuid>",
    "assignedMemberIds": ["<org-member-uuid>"],
    "goals": "Deliver Phase 1 client portal with baseline governance",
    "notes": "Weekly client sync every Tuesday"
  }
  ```
- **Response (`201 Created`)**: `{ "project": Project }`.
- **Validation**: `createProjectSchema` (enforces required fields, valid enums, optional email, non-negative budget, and `expectedDeadline >= startDate`).
- **Authentication**: Required (`requireActiveOrgApiAuth`; org `viewer` role blocked with `403`).
- **Errors**: `400 Bad Request` (`INVALID_JSON`, `VALIDATION_ERROR`, or invalid cross-org member), `401 Unauthorized`, `403 Forbidden`, `503 Service Unavailable`.
- **Status**: **Implemented (Step 4)**.

---

## 4. `GET /api/projects/[projectId]`

- **Purpose**: Retrieve a single project by UUID within the active organization, including hydrated assigned members.
- **Method**: `GET`
- **Request**: Path param `projectId` (UUID).
- **Response (`200 OK`)**: `{ "project": Project }`.
- **Validation**: `projectIdParamSchema` (`z.string().uuid()`).
- **Authentication**: Required (`requireActiveOrgApiAuth`).
- **Errors**: `400 Bad Request`, `401 Unauthorized`, `404 Not Found` (not found or belongs to another organization), `503 Service Unavailable`.
- **Status**: **Implemented (Step 4)**.

---

## 5. `PATCH /api/projects/[projectId]`

- **Purpose**: Update project metadata, owner, or status (with lifecycle transition validation and admin-only archive/restore/owner reassignment).
- **Method**: `PATCH`
- **Request**: Partial `updateProjectSchema` fields (`name`, `clientName`, `clientContactEmail`, `description`, `projectType`, `status`, `priority`, `startDate`, `expectedDeadline`, `estimatedBudget`, `currency`, `ownerUserId`, `goals`, `notes`, `progressPercent`).
- **Response (`200 OK`)**: `{ "project": Project }`.
- **Validation**: `projectIdParamSchema` + `updateProjectSchema` (requires at least one field).
- **Authentication**: Required (`requireActiveOrgApiAuth` + project edit/admin role checks).
- **Errors**: `400 Bad Request` (validation or invalid status transition), `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `503 Service Unavailable`.
- **Status**: **Implemented (Step 4)**.

---

## 5b. `DELETE /api/projects/[projectId]`

- **Purpose**: Permanently delete a project only when it has no dependent meeting, requirement, decision, or scope history (`409 Conflict` if history exists — recommends archiving instead).
- **Method**: `DELETE`
- **Request**: Path param `projectId` (UUID).
- **Response (`200 OK`)**: `{ "mode": "deleted" }`.
- **Authentication**: Required (org `owner`/`admin` or project `lead`/creator).
- **Errors**: `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `503 Service Unavailable`.
- **Status**: **Implemented (Step 4)**.

---

## 5c. `GET / POST / DELETE /api/projects/[projectId]/members`

- **Purpose**: List, assign/update (`lead` | `editor` | `viewer`), or remove project team members (verifying active organization membership and protecting current project owner from removal).
- **Authentication**: Required (`GET`: org member; `POST`/`DELETE`: org `owner`/`admin` or project `lead`).
- **Errors**: `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.
- **Status**: **Implemented (Step 4)**.

---

## 6. `GET / POST /api/projects/[projectId]/meetings`

- **Purpose**: List meetings for an authorized project (`search`, `processingStatus`, `dateFrom`, `dateTo`, `sort`, `page`, `pageSize`) or create a new meeting (optionally ingesting initial pasted transcript text).
- **Authentication**: Required (`requireActiveOrgApiAuth` + project read/write access; viewers blocked from creation with `403`).
- **Errors**: `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found` (cross-org or missing project).
- **Status**: **Implemented (Step 5)**.

---

## 7. `GET / PATCH / DELETE /api/meetings/[meetingId]`

- **Purpose**: Fetch single meeting details with sources, edit meeting metadata (`title`, `meetingDate`, `duration`, `platform`, `description`, `participants`, `sourceType`), or delete a meeting (admin/owner/project lead only; cleans up private storage objects).
- **Authentication**: Required (`requireActiveOrgApiAuth` + project role checks).
- **Errors**: `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.
- **Status**: **Implemented (Step 5)**.

---

## 8. `GET / POST /api/meetings/[meetingId]/transcript` & `GET / POST /api/meetings/[meetingId]/sources`

- **Purpose**:
  - `GET /api/meetings/[meetingId]/transcript`: Retrieve normalized transcript text, parsed speaker/timestamp segments, transcript metadata, processing state, and source records.
  - `POST /api/meetings/[meetingId]/transcript`: Paste/normalize transcript text (`action: "paste"`) or retry extraction from an existing stored source (`action: "retry"`).
  - `POST /api/meetings/[meetingId]/sources`: Upload `multipart/form-data` source file (`.txt`, `.vtt`, `.srt`, `.pdf`, `.docx`, or staged `.mp3`/`.wav`/`.m4a`/`.webm`), store privately in `meeting-sources` (`<orgId>/<projectId>/<meetingId>/...`), extract & normalize text server-side.
  - `GET /api/meetings/[meetingId]/sources?sourceId=...`: List source records or generate an authorized 120-second signed download URL.
- **Errors**: `400 Bad Request` (invalid MIME/size/extension/signature), `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `422 Unprocessable Entity` (extraction/parse failure, persisting `processing_status: "failed"`).
- **Status**: **Implemented (Step 5)**.

---

## 9. `GET /api/requirements` & `GET /api/projects/[projectId]/requirements`

- **Purpose**: List organization-wide or project-scoped extracted requirements with 16-category filters, human review status filters, AI signal filters, search, sorting, pagination, and live dashboard metric counts.
- **Authentication**: Required (`requireActiveOrgApiAuth` + project read access).
- **Errors**: `400 Bad Request`, `401 Unauthorized`, `404 Not Found`.
- **Status**: **Implemented (Step 6)**.

---

## 9b. `POST / GET /api/meetings/[meetingId]/analyze`

- **Purpose**: Execute server-side Gemini AI extraction (`@google/genai` Interactions API) against a completed meeting transcript with chunking, verbatim evidence verification, contradiction detection, deduplication, and `ai_extraction_runs` tracking (`GET` lists extraction runs for the meeting).
- **Authentication**: Required (`requireActiveOrgApiAuth` + non-viewer write RBAC + sliding-window rate limit).
- **Errors**: `400 Bad Request` (unprocessed/empty transcript), `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict` (run already in progress), `422 Unprocessable Entity`, `429 Too Many Requests`, `502`/`503`/`504` (safe sanitized provider errors).
- **Status**: **Implemented (Step 6)**.

---

## 9c. `GET / PATCH /api/requirements/[requirementId]`, `POST /review`, & `GET /evidence`

- **Purpose**:
  - `GET /api/requirements/[requirementId]`: Fetch full requirement detail, immutable original AI fields, verbatim evidence quotes, and audit review trail.
  - `PATCH /api/requirements/[requirementId]`: Edit title/description/category/reviewNotes while preserving immutable original AI extraction fields and logging description edit audit entries.
  - `POST /api/requirements/[requirementId]/review`: Record internal reviewer action (`confirm` | `reject` | `mark_unclear` | `reset_pending`), notes, and optional edited description while keeping stakeholder approval separate.
  - `GET /api/requirements/[requirementId]/evidence`: Retrieve ordered verbatim evidence quotes with speaker/timestamp/verification metadata.
- **Status**: **Implemented (Step 6)**.

---

## 10. `GET /api/decisions`

- **Purpose**: List chronological project decision memory entries.
- **Method**: `GET`
- **Request**: Query filter `projectId` (Phase 5).
- **Response (Phase 5)**: `{ "decisions": Decision[] }`.
- **Validation**: UUID query check (Phase 5).
- **Authentication**: Required (Phase 5).
- **Errors**: `401 Unauthorized`, `501 Not Implemented` (current foundation).
- **Status**: **Scaffolded**.

---

## 11. `GET /api/scope-changes`

- **Purpose**: List baseline vs. incoming scope changes and classifications.
- **Method**: `GET`
- **Request**: Query filters `projectId`, `classification`, `reviewStatus` (Phase 6).
- **Response (Phase 6)**: `{ "scopeChanges": ScopeChange[] }`.
- **Validation**: UUID and enum query checks (Phase 6).
- **Authentication**: Required (Phase 6).
- **Errors**: `401 Unauthorized`, `501 Not Implemented` (current foundation).
- **Status**: **Scaffolded**.

---

## 12. `POST /api/ai/extract-requirements`

- **Purpose**: Run structured requirement & evidence extraction on a meeting transcript via OpenRouter.
- **Method**: `POST`
- **Request**: `{ "projectId": uuid, "meetingId": uuid, "transcriptText": string (30..250000 chars), "modelOverride"?: string }`.
- **Response (Phase 4)**: `200 OK` with validated `AIRequirementExtractionOutput` + token usage metadata.
- **Validation**: `extractRequirementsRequestSchema` (request) + `aiRequirementExtractionOutputSchema` (AI output).
- **Authentication**: Required + rate-limit check (Phase 4).
- **Errors**: `400 Bad Request`, `501 Not Implemented` (current foundation).
- **Status**: **Scaffolded**.

---

## 13. `POST /api/ai/analyze-scope`

- **Purpose**: Compare candidate meeting summary against an immutable baseline `scope_versions` record.
- **Method**: `POST`
- **Request**: `{ "projectId": uuid, "baselineScopeVersionId": uuid, "meetingId": uuid, "candidateSummary": string }`.
- **Response (Phase 6)**: `200 OK` with validated `AIScopeComparisonOutput`.
- **Validation**: `analyzeScopeRequestSchema` (request) + `aiScopeComparisonOutputSchema` (AI output).
- **Authentication**: Required (Phase 6).
- **Errors**: `400 Bad Request`, `501 Not Implemented` (current foundation).
- **Status**: **Scaffolded**.
