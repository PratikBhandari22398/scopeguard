# Security Baseline

1. **Secrets Handling**:
   - `.env.local` and `.env.*.local` are gitignored; only placeholder keys live in `.env.example`.
   - `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, and `WHISPER_API_KEY` are strictly server-only and guarded by `assertServerRuntime()`.
   - Environment validation (`validateClientEnv`, `validateServerEnv`) checks URL/field validity via Zod without ever logging secret values.
2. **Input & AI Output Validation**:
   - Every API handler validates incoming JSON/params with Zod (`400 Bad Request` on invalid input).
   - AI-generated responses are treated as untrusted until validated by Zod output schemas (`src/lib/ai/schemas.ts`).
   - Text inputs pass through `sanitizePlainText()` and uploads are constrained by `validateMeetingUploadFile()`.
3. **Database Access & Immutability**:
   - PostgreSQL Row Level Security (RLS) is enabled across all 16 tables in `supabase/migrations/20261206000001_initial_schema.sql`.
   - Approved `scope_versions` rows are protected against silent overwrite via database trigger.
4. **Honest Integration Boundaries**:
   - Unconnected endpoints return `501 Not Implemented` rather than fabricated success responses.
   - Demo data is explicitly labeled and never presented as live Supabase or AI output.

See [security-overview.md](./security-overview.md), [authentication.md](./authentication.md), and [data-privacy.md](./data-privacy.md).
