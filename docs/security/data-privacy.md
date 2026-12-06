# Data Privacy & Transcript Handling

- Meeting transcripts and recordings must be stored in private Supabase Storage buckets (never `public/`).
- Control characters are stripped via `sanitizePlainText()` before storage or prompt assembly.
- Secret values are never logged by `scripts/check-env.ts`, `/api/health`, or error envelopes.
- AI prompts send only the minimal project context needed for the requested capability.
