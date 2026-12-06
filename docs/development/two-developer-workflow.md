# Two-Developer Collaboration Workflow

ScopeGuard is built by two developers:

- **Developer 1**: Pratik Bhandari (Repository owner)
- **Developer 2**: Collaborator (manually invited by repository owner on GitHub)

## 1. Initial Setup for Both Developers

1. Clone the private repository:
   ```bash
   git clone https://github.com/PratikBhandari22398/scopeguard.git
   cd scopeguard
   ```
2. Install dependencies and verify local environment:
   ```bash
   npm install
   cp .env.example .env.local
   npm run dev
   ```

## 2. Independent Feature Ownership

To minimize merge conflicts:

- Divide work along `src/features/*`, `src/components/*`, and `src/services/*` boundaries (for example, Developer 1 builds Auth + Projects + Database wiring while Developer 2 builds Meetings + Requirement Extraction + Scope UI).
- Never work on the same route or component simultaneously without coordinating on a shared branch or splitting components first.

## 3. Feature Branch & Pull Request Loop

1. Always branch from the latest `develop`:
   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b feature/your-task
   ```
2. Implement changes and run all local checks:
   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```
3. Push your branch and open a Pull Request targeting `develop`:
   ```bash
   git push -u origin feature/your-task
   ```
4. The other developer reviews the PR, verifies CI (`ci.yml` and `pull-request-checks.yml`) is green, and merges into `develop`.
5. Once `develop` is stable and verified, open a PR from `develop` -> `main` for release.

## 4. Resolving Merge Conflicts Safely

If `develop` moved ahead while you worked on `feature/your-task`:

```bash
git checkout develop
git pull origin develop
git checkout feature/your-task
git merge develop
# Resolve conflicts carefully in your editor, re-run checks, then:
git add .
git commit -m "chore: merge develop into feature/your-task"
git push
```

Never use `git push --force` on `main` or `develop`.
