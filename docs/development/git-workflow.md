# Git Workflow (Team DUO)

ScopeGuard is built collaboratively by two developers (`Team: DUO`) through GitHub Pull Requests. Repository permissions and collaborator invitations are managed manually by the repository owner.

## Branch Conventions

- `main`: Stable, reviewed, deployable code. **Never push directly to `main`.**
- `develop`: Shared integration branch where completed features are tested together.
- `feature/<short-name>`: New capabilities (e.g. `feature/project-dashboard`, `feature/requirement-extraction`, `feature/scope-comparison`, `feature/meeting-upload`).
- `fix/<short-name>`: Bug fixes (e.g. `fix/sidebar-responsive`).
- `docs/<short-name>`: Documentation updates (e.g. `docs/database-schema`).
- `chore/<short-name>`: Tooling, CI, or dependency maintenance.

## Commit Conventions

Use clear Conventional Commits:

- `feat: add project creation API persistence`
- `fix: adjust mobile sidebar drawer spacing`
- `docs: update scope version RLS notes`
- `chore: configure vitest coverage thresholds`

## Daily Commands

1. Update local `develop`:
   ```bash
   git checkout develop
   git pull origin develop
   ```
2. Create a branch from `develop`:
   ```bash
   git checkout -b feature/requirement-extraction
   ```
3. Stage, commit, and push:
   ```bash
   git status
   git add <files>
   git commit -m "feat: implement requirement extraction service"
   git push -u origin feature/requirement-extraction
   ```
4. Open a Pull Request into `develop` on GitHub.
5. Keep `main` updated locally:
   ```bash
   git checkout main
   git pull origin main
   ```
