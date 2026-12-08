# ScopeGuard — Environment Variables

All environment variables are validated by `src/lib/security/env.ts` (`scripts/check-env.ts`).

| Variable                               | Required     | Exposure                  | Default                 | Description                                             |
| :------------------------------------- | :----------- | :------------------------ | :---------------------- | :------------------------------------------------------ |
| `NEXT_PUBLIC_APP_URL`                  | Yes          | Public (Browser + Server) | `http://localhost:3000` | Canonical origin used for auth redirects & invite URLs  |
| `NEXT_PUBLIC_SUPABASE_URL`             | Yes          | Public (Browser + Server) | —                       | Supabase project HTTPS URL                              |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes          | Public (Browser + Server) | —                       | Supabase publishable (`sb_publishable_...`) or anon key |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`        | Fallback     | Public                    | —                       | Optional alias if `PUBLISHABLE_KEY` is omitted          |
| `GEMINI_API_KEY`                       | Yes (for AI) | **Server-Only**           | —                       | Google Gemini API key (`@google/genai`)                 |
| `GEMINI_MODEL`                         | Optional     | **Server-Only**           | `gemini-2.5-flash`      | Gemini model ID (verified with `gemini-3.5-flash-lite`) |
| `SUPABASE_SERVICE_ROLE_KEY`            | Optional     | **Server-Only**           | —                       | Privileged key for automated admin/email dispatch only  |
| `OPENROUTER_API_KEY`                   | Optional     | **Server-Only**           | —                       | Legacy fallback key if OpenRouter adapter is configured |
| `OPENROUTER_MODEL`                     | Optional     | **Server-Only**           | —                       | Optional OpenRouter model override                      |
| `WHISPER_API_URL`                      | Optional     | **Server-Only**           | —                       | Deferred audio transcription endpoint                   |
| `WHISPER_API_KEY`                      | Optional     | **Server-Only**           | —                       | Deferred audio transcription key                        |

> **Security Rule**: Never expose `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` with a `NEXT_PUBLIC_` prefix or commit `.env.local` to Git.

---

**Related**: [DEPLOYMENT.md](DEPLOYMENT.md) · [SECURITY.md](SECURITY.md)
