## Summary

<!-- Briefly describe what this PR changes and why. -->

## Related Branch / Phase

- Target branch: `develop` (or `main` for release merges from `develop`)
- Roadmap phase: <!-- e.g. Phase 2: Project Management -->

## Type of Change

- [ ] `feature`: New feature or UI/API capability
- [ ] `fix`: Bug fix
- [ ] `docs`: Documentation only
- [ ] `chore`: Tooling, configuration, or maintenance
- [ ] `refactor`: Internal code improvement without behavior change

## Checklist

- [ ] Code follows ScopeGuard's layered architecture (`app` -> `services` -> `repositories` / `lib`)
- [ ] Input and AI output boundaries are validated with Zod
- [ ] No secrets, `.env.local`, or hardcoded API keys included
- [ ] Demo data / unimplemented features are clearly labeled (not presented as live)
- [ ] `npm run lint` passes
- [ ] `npm run typecheck` passes
- [ ] `npm test` passes
- [ ] `npm run build` passes
