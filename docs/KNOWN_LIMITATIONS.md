# ScopeGuard — Known Limitations & Deferred Scope

1. **Google Meet Auto-Join & Live Recording**: Explicitly deferred out of scope for this release. `src/services/integrations/google-meet.service.ts` remains an isolated placeholder adapter; teams ingest meetings via manual transcript entry or file upload.
2. **Whisper Audio Transcription**: `src/lib/transcription/whisper-adapter.ts` is prepared for future phase integration when `WHISPER_API_URL` and `WHISPER_API_KEY` are configured. Currently, text/document formats (`.txt`, `.md`, `.vtt`, `.srt`, `.docx`, `.json`) are supported end-to-end.
3. **Automated Invitation Email Dispatch**: Without `SUPABASE_SERVICE_ROLE_KEY` and Supabase SMTP configured, `POST /api/organizations/invitations` persists the invitation and returns a secure shareable `/invite/[token]` link instead of sending an automated email.
4. **Authenticated Browser E2E Walkthrough**: Automated unit/integration tests (`29` files / `124` tests), live Gemini smoke tests, and unauthenticated Chrome/API checks all passed; full signed-in multi-role browser walkthrough requires verified test accounts on the remote Supabase project (see [TEST_ACCOUNTS.md](TEST_ACCOUNTS.md)).
