# ScopeGuard — Backend Architecture

## 1. Backend Architecture Diagram

```mermaid
flowchart LR
  Route["API Route Handler (src/app/api/*)"] --> Auth["requireActiveOrgApiAuth() / Session Guard"]
  Auth --> Zod["Zod Schema Validation (src/lib/validations/*)"]
  Zod --> Service["Domain Service (src/services/*)"]
  Service --> RBAC["Role & Tenant Checks"]
  RBAC --> Repo["Supabase Repository (src/repositories/*)"]
  RBAC --> AI["Gemini Providers (src/lib/ai/*)"]
  Repo --> PG["Supabase PostgreSQL (RLS + RPCs)"]
  Service --> Err["handleDomainApiError / sanitizeGeminiErrorMessage"]
  Err --> Route
```

---

## 2. Layered Responsibilities

1. **API Route Handlers (`src/app/api/`)**: Parse URL/body params, enforce `requireActiveOrgApiAuth()` (or `requireApiAuth()`), validate payloads with Zod, delegate to domain services, and return standardized JSON responses (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`, `503`).
2. **Domain Services (`src/services/`)**: Enforce business rules and role permissions (`ProjectService`, `MeetingService`, `RequirementService`, `RequirementExtractionService`, `DecisionService`, `ScopeService`, `DeliverableService`, `ActionItemService`, `ProjectBriefService`, `OrganizationService`).
3. **Repositories (`src/repositories/`)**: Encapsulate typed Supabase queries (`Database` from `src/lib/supabase/types.ts`), RPC calls, and domain mappers.
4. **Error Handling (`src/lib/utils/domain-api.ts`, `src/lib/utils/requirement-api.ts`)**: `DomainServiceError` maps business/permission errors to exact HTTP status codes and strips sensitive tokens before returning responses.

---

**Related**: [ARCHITECTURE.md](ARCHITECTURE.md) · [API_REFERENCE.md](API_REFERENCE.md) · [DATABASE.md](DATABASE.md)
