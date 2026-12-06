# ScopeGuard API Overview

All backend routes reside under `src/app/api/` as Next.js App Router Route Handlers.

## Conventions

- **JSON Envelopes**: Errors follow `{ error: { code, message, details?, plannedPhase?, implementationStatus? } }`.
- **Input Validation**: All request bodies and route parameters are validated with Zod (`src/lib/validations/`). Invalid inputs return `400 Bad Request`.
- **Honest Scaffold Behavior**: Unconnected persistence and AI endpoints return `501 Not Implemented` rather than returning fabricated success payloads.
- **Authentication (Phase 2)**: Protected endpoints will verify Supabase Auth session cookies and organization membership via RLS.
