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

- **Purpose**: List projects belonging to the authenticated user's organization.
- **Method**: `GET`
- **Request**: Query filters (`status`, `search`) planned for Phase 2.
- **Response (Phase 2)**: `{ "projects": Project[] }`
- **Validation**: Query filter validation via Zod (Phase 2).
- **Authentication**: Required (Supabase Auth session + org membership).
- **Errors**: `401 Unauthorized`, `501 Not Implemented` (current foundation).
- **Status**: **Scaffolded** (returns `501 Not Implemented`).

---

## 3. `POST /api/projects`

- **Purpose**: Create a new project inside the user's organization.
- **Method**: `POST`
- **Request**:
  ```json
  {
    "name": "Northstar Client Portal",
    "clientName": "Northstar Logistics",
    "description": "Optional summary",
    "status": "active"
  }
  ```
- **Response (Phase 2)**: `201 Created` with `{ "project": Project }`.
- **Validation**: `createProjectSchema` (`name` 2-120 chars, `clientName` 2-120 chars, `status` enum).
- **Authentication**: Required (Phase 2).
- **Errors**: `400 Bad Request` (`INVALID_JSON` or `VALIDATION_ERROR`), `401 Unauthorized` (Phase 2), `501 Not Implemented` (current foundation).
- **Status**: **Scaffolded** (validates input with Zod, returns `501 Not Implemented`).

---

## 4. `GET /api/projects/[projectId]`

- **Purpose**: Retrieve a single project by UUID.
- **Method**: `GET`
- **Request**: Path param `projectId` (UUID).
- **Response (Phase 2)**: `200 OK` with `{ "project": Project }`.
- **Validation**: `projectIdParamSchema` (`z.string().uuid()`).
- **Authentication**: Required (Phase 2).
- **Errors**: `400 Bad Request` on invalid UUID, `404 Not Found` (Phase 2), `501 Not Implemented` (current foundation).
- **Status**: **Scaffolded** (validates UUID, returns `501 Not Implemented`).

---

## 5. `PATCH /api/projects/[projectId]`

- **Purpose**: Update project metadata or status.
- **Method**: `PATCH`
- **Request**: `{ "name"?: string, "clientName"?: string, "description"?: string | null, "status"?: ProjectStatus }`.
- **Response (Phase 2)**: `200 OK` with `{ "project": Project }`.
- **Validation**: `projectIdParamSchema` + `updateProjectSchema` (requires at least one field).
- **Authentication**: Required (Phase 2).
- **Errors**: `400 Bad Request`, `401 Unauthorized` (Phase 2), `501 Not Implemented` (current foundation).
- **Status**: **Scaffolded** (validates params & body, returns `501 Not Implemented`).

---

## 6. `GET /api/meetings`

- **Purpose**: List meetings for a project.
- **Method**: `GET`
- **Request**: Query param `projectId` (Phase 3).
- **Response (Phase 3)**: `{ "meetings": Meeting[] }`.
- **Validation**: `projectId` UUID validation (Phase 3).
- **Authentication**: Required (Phase 3).
- **Errors**: `401 Unauthorized`, `501 Not Implemented` (current foundation).
- **Status**: **Scaffolded**.

---

## 7. `POST /api/meetings`

- **Purpose**: Create a meeting record for a project.
- **Method**: `POST`
- **Request**: `{ "projectId": uuid, "title": string, "heldAt"?: isoDatetime, "sourceType"?: ProjectSourceType, "participants"?: string[], "transcriptText"?: string }`.
- **Response (Phase 3)**: `201 Created` with `{ "meeting": Meeting }`.
- **Validation**: `createMeetingSchema`.
- **Authentication**: Required (Phase 3).
- **Errors**: `400 Bad Request`, `501 Not Implemented` (current foundation).
- **Status**: **Scaffolded**.

---

## 8. `POST /api/meetings/upload`

- **Purpose**: Upload and sanitize a meeting transcript payload for storage & processing.
- **Method**: `POST`
- **Request**: `{ "projectId": uuid, "meetingTitle": string, "transcriptText": string (20..250000 chars), "participants"?: string[] }`.
- **Response (Phase 3)**: `202 Accepted` with `{ "meeting": Meeting, "jobStatus": "queued" }`.
- **Validation**: `uploadMeetingTranscriptSchema` + `validateMeetingUploadFile()` limits for file uploads.
- **Authentication**: Required (Phase 3).
- **Errors**: `400 Bad Request`, `413 Payload Too Large` (Phase 3), `501 Not Implemented` (current foundation).
- **Status**: **Scaffolded**.

---

## 9. `GET /api/requirements`

- **Purpose**: List extracted and manual requirements with governance status fields.
- **Method**: `GET`
- **Request**: Query filters `projectId`, `status`, `category` (Phase 4).
- **Response (Phase 4)**: `{ "requirements": Requirement[] }`.
- **Validation**: UUID and enum query checks (Phase 4).
- **Authentication**: Required (Phase 4).
- **Errors**: `401 Unauthorized`, `501 Not Implemented` (current foundation).
- **Status**: **Scaffolded**.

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
