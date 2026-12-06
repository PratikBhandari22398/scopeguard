# Architecture Overview

**Product**: ScopeGuard — _Your project's memory. Your scope's protection._
**Team**: DUO (2 developers collaborating via GitHub PR workflow)

ScopeGuard is organized as a modular Next.js App Router application with strict layer separation so two developers can build independent capabilities concurrently without coupling UI directly to persistence or AI provider code.

## Core Layers

1. **Routes & Layouts (`src/app/`)**: App Router pages, route groups (`(auth)`, `(dashboard)`), `loading.tsx` / `error.tsx` conventions, and thin API Route Handlers (`src/app/api/`).
2. **UI Components (`src/components/`)**: Reusable editorial primitives (`ui/`), shell navigation (`layout/`), shared loading/empty/error/demo conventions (`shared/`), and feature views.
3. **Reusable Hooks (`src/hooks/`)**: Shared client hooks (`useDebounce`, `useDisclosure`) decoupled from domain views.
4. **Feature Modules (`src/features/`)**: Explicit boundaries for all 11 future ScopeGuard modules (Auth, Organizations, Projects, Meetings, Requirements, Evidence, Decisions, Scope Intelligence, Approvals/Versioning, Deliverables, Action Items, plus Project Brief & Clarification).
5. **Services (`src/services/`)**: Business logic, validation orchestration, and AI/integration workflows.
6. **Repositories (`src/repositories/`)**: Data-access interfaces and Supabase PostgreSQL adapters.
7. **Shared Libraries (`src/lib/`)**: Supabase clients, OpenRouter AI abstraction, Whisper transcription interface, Zod schemas, security/env validation, and clearly labeled demo data.
8. **Types & Config (`src/types/`, `src/config/`)**: Strict TypeScript contracts and centralized `APP_CONFIG`.

See also [system-overview.md](./system-overview.md) and [folder-structure.md](./folder-structure.md).
