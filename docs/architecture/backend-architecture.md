# Backend Architecture

## Layered Server Design

ScopeGuard separates HTTP transport from business logic and database persistence:

1. **Route Handlers (`src/app/api/`)**: Parse JSON/params, run Zod validation, handle auth/session checks (Phase 2), delegate to services, and return standardized JSON envelopes.
2. **Application Services (`src/services/`)**: Enforce domain rules, sanitize untrusted text, coordinate AI + repository calls.
3. **Repositories (`src/repositories/`)**: Encapsulate Supabase PostgreSQL queries behind clean TypeScript interfaces.
4. **Validation & Security (`src/lib/validations/`, `src/lib/security/`)**: Zod schemas, upload limits, and `assertServerRuntime()` guards preventing service-role keys from running in browser bundles.

## Phase 1 Implementation Status

- `GET /api/health` is implemented and returns service readiness booleans without leaking credentials.
- Domain endpoints validate request payloads via Zod (`400` on invalid input) and return `501 Not Implemented` until Supabase persistence and OpenRouter execution are connected in Phases 2–6.
