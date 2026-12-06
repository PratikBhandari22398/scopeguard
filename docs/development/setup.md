# Development Setup

## Prerequisites

- Node.js `>= 20.11.0`
- npm `>= 10`
- Git

## Quick Start

1. Clone the repository:
   ```bash
   git clone https://github.com/PratikBhandari22398/scopeguard.git
   cd scopeguard
   ```
2. Install dependencies cleanly:
   ```bash
   npm ci
   ```
3. Copy the environment placeholder file:
   ```bash
   cp .env.example .env.local
   ```
4. Validate environment & project structure:
   ```bash
   npm run check:env
   npm run validate:project
   ```
5. Start the local development server:
   ```bash
   npm run dev
   ```

## Validation Commands

- `npm run typecheck` — TypeScript strict check (`tsc --noEmit`)
- `npm run lint` — ESLint check
- `npm run format:check` — Prettier formatting verification
- `npm test` — Vitest unit and integration tests
- `npm run build` — Production Next.js build

See [local-setup.md](./local-setup.md) and [two-developer-workflow.md](./two-developer-workflow.md) for extended instructions.
