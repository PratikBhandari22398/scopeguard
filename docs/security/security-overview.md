# Security Overview

ScopeGuard handles sensitive client meeting transcripts, commercial scope commitments, and third-party AI credentials.

## Core Security Controls

1. **Server-Only Secrets**: `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, and `WHISPER_API_KEY` are never prefixed with `NEXT_PUBLIC_` and are guarded by `assertServerRuntime()`.
2. **Database Isolation**: PostgreSQL Row Level Security (RLS) isolates every project and artifact to its owning organization.
3. **Immutable Scope History**: Database triggers block updates/deletes to locked `scope_versions` rows.
4. **Untrusted Inputs & AI Outputs**: Requests, uploaded transcripts, and AI JSON payloads are sanitized and Zod-validated before use.
5. **Upload Guardrails**: `validateMeetingUploadFile()` enforces extension allowlists, MIME checks, and byte limits (5 MB transcripts, 50 MB audio).
