# ADR-001: Initial ScopeGuard Architecture

- **Date**: 2026-12-06
- **Status**: Accepted
- **Authors**: Pratik Bhandari (Repository Owner) & Teammate

## Context

ScopeGuard requires a foundation where two developers can independently build UI modules, backend services, database schemas, and AI pipelines without tight coupling or premature fake implementations.

## Decision

1. Use **Next.js App Router + TypeScript (strict) + Tailwind CSS + React Hook Form + Zod** as a unified full-stack codebase deployable on Vercel.
2. Separate backend concerns into `app/api` (transport) -> `services` (use-cases) -> `repositories` (Supabase access) and `lib/ai` (OpenRouter adapter + Zod output schemas).
3. Use **Supabase PostgreSQL** with RLS enabled on all 16 domain tables and trigger-enforced immutability on locked `scope_versions`.
4. Keep **AI confidence**, **evidence availability**, **human review**, and **client approval** as separate fields so AI output is never silently treated as approved scope.
5. Clearly label Phase 1 demo datasets and return `501 Not Implemented` on unconnected API endpoints rather than fabricating live persistence.

## Consequences

- Both developers can work concurrently on isolated `src/features/*` and `src/components/*` modules on feature branches targeting `develop`.
- Phase 2–9 features can attach real Supabase and OpenRouter implementations without refactoring UI contracts or validation schemas.
