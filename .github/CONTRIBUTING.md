# Contributing to ScopeGuard

Thank you for contributing to **ScopeGuard** ("Your project's memory. Your scope's protection.").

This repository is set up for structured collaboration between the two initial project developers (`main` + `develop` + short-lived feature branches).

## Branch Strategy

- `main`: Stable, reviewed, production-ready code. **No direct pushes.**
- `develop`: Shared integration branch. All feature, fix, docs, and chore branches merge here via Pull Request.
- `feature/<short-name>`: New capabilities (e.g. `feature/project-dashboard`, `feature/requirement-extraction`).
- `fix/<short-name>`: Bug fixes (e.g. `fix/sidebar-responsive`).
- `docs/<short-name>`: Documentation updates (e.g. `docs/database-schema`).
- `chore/<short-name>`: Tooling, CI, dependency updates.

## Pull Request Workflow

1. Pull the latest `develop`:
   ```bash
   git checkout develop
   git pull origin develop
   ```
2. Create a focused branch:
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. Run quality checks before pushing:
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```
4. Push your branch and open a Pull Request targeting `develop`.
5. Wait for CI checks and teammate review before merging.
6. Never force-push (`git push --force`) to `main` or `develop`.

## Code Standards

- TypeScript strict mode (`strict: true`) with zero `any` escape hatches where avoidable.
- Validate all external inputs and AI outputs with Zod schemas.
- Keep business logic in `src/services/` and `src/features/`, data access in `src/repositories/`, and thin handlers in `src/app/api/`.
- Never expose `SUPABASE_SERVICE_ROLE_KEY` or AI keys in client components (`NEXT_PUBLIC_*`).
- Never label demo/mock data or planned features as real implemented functionality.

See `docs/development/two-developer-workflow.md` and `docs/development/git-workflow.md` for detailed guides.
