# Contributing to ScopeGuard

1. **Branching**: Create feature or fix branches from `develop` or the active release branch. Never force-push shared branches.
2. **Code Standards**:
   - TypeScript strict mode (`npm run typecheck`)
   - Prettier formatting (`npm run format:check`)
   - ESLint (`npm run lint`)
   - All API routes must validate input with Zod and enforce `requireActiveOrgApiAuth()` (or `requireApiAuth()`).
   - Never expose `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` to client components.
3. **Testing**: Add unit/integration tests under `tests/unit/` or `tests/integration/` and run `npm test` + `npm run build` before opening a PR.
4. **Database Changes**: Add sequential SQL migrations under `supabase/migrations/` without modifying already-applied migrations. Keep RLS enabled on all tables.

See also [.github/CONTRIBUTING.md](../.github/CONTRIBUTING.md).
