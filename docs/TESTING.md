# ScopeGuard — Testing & Quality Verification

## 1. Automated Commands

```bash
npm run format:check      # Prettier formatting verification
npm run typecheck         # TypeScript strict check (tsc --noEmit)
npm run lint              # ESLint check
npm test                  # Vitest unit & integration suite (29 files, 124 tests)
npm run validate:project  # ScopeGuard structural validation script
npm run build             # Production Next.js Turbopack build
npx tsx scripts/smoke-gemini.ts  # Live Gemini API smoke test
```

## 2. Test Coverage Breakdown

- **Unit Tests (`tests/unit/`)**:
  - `auth-security.test.ts`, `auth-validations.test.ts`, `env-validation.test.ts`, `upload-security.test.ts`
  - `organization-service.test.ts`, `project-service.test.ts`, `meeting-service.test.ts`
  - `transcript-parsing-and-extraction.test.ts`, `requirement-extraction.test.ts`, `requirement-database-and-workflow.test.ts`
  - `gemini-provider.test.ts`, `ai-service.test.ts`
  - `decisions-and-scope-services.test.ts`, `mvp-validations-and-schemas.test.ts`, `mvp-modules-full.test.ts`
  - UI tests: `onboarding-ui.test.tsx`, `requirement-ui.test.tsx`, `session-and-onboarding-guards.test.tsx`
- **Integration / API Contract Tests (`tests/integration/`)**:
  - `health-route.test.ts`, `api-contracts.test.ts`, `mvp-api-auth-contracts.test.ts`
  - `auth-org-routes.test.ts`, `organization-onboarding.test.ts`, `project-routes.test.ts`, `meeting-routes.test.ts`, `requirement-routes.test.ts`

## 3. Chrome Browser Verification

- Verified in headless Google Chrome via CDP across `1440px`, `1280px`, `768px`, `390px`, and `360px` viewports on `/`, `/login`, `/register`, and `/forgot-password` (`0` console errors, `0` runtime exceptions, `0` failed network requests, `0` horizontal overflow).
- Live unauthenticated security verified on `http://localhost:3001`: `307` redirects on protected pages, `401` on all 25 tested API routes.

## 4. Known Limitations

- Authenticated live browser walkthroughs and multi-role account provisioning require manual email verification on the remote Supabase project (no `SUPABASE_SERVICE_ROLE_KEY` is stored in `.env.local`).
- Google Meet auto-join and Whisper audio transcription are intentionally deferred out of scope for this release.
