# Security Policy

## Supported Versions

ScopeGuard is currently in active initial foundation development (`0.1.x`). Security fixes are applied to `main` and `develop`.

## Reporting a Vulnerability

If you discover a security vulnerability in ScopeGuard, **do not open a public GitHub issue**.

Instead, report it privately to the repository owner using GitHub Security Advisories (Private Vulnerability Reporting) or direct private contact with the repository maintainer.

Please include:

- A clear description of the vulnerability and potential impact.
- Steps to reproduce or proof-of-concept details.
- Affected files, endpoints, or configuration.

## Security Architecture Commitments

1. **Secrets & Credentials**
   - Never commit `.env.local`, API keys, or service-role keys.
   - `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, and `WHISPER_API_KEY` are strictly server-only.
   - Secrets must never be logged in server logs, error payloads, or client bundles.

2. **Database & Access Control**
   - PostgreSQL Row Level Security (RLS) is enforced on all domain tables.
   - Data access is scoped to organization membership and project permissions.
   - Approved historical scope versions are immutable and never silently overwritten.

3. **Untrusted Input & AI Output Validation**
   - All API request payloads are validated with Zod schemas at route boundaries.
   - Uploaded transcripts, audio files, and AI-generated structured outputs are treated as untrusted input until schema-validated and sanitized.
   - File upload size, MIME types, and extensions are strictly constrained (`src/lib/security/upload.ts`).
