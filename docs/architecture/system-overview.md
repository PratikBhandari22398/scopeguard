# ScopeGuard System Overview

**Tagline:** "Your project's memory. Your scope's protection."

ScopeGuard is an AI-powered Project Scope Intelligence Platform built on Next.js (App Router), TypeScript, Tailwind CSS, Supabase (PostgreSQL + Auth + Storage), and OpenRouter.

## Three Core Intelligence Engines

1. **Meeting-to-Scope Intelligence**: Converts meeting transcripts (and planned Whisper audio transcriptions) into structured requirements, deliverables, acceptance criteria, and action items.
2. **Evidence & Decision Intelligence**: Maintains persistent project memory linking requirements to verbatim transcript evidence and tracking chronological stakeholder decisions.
3. **Scope Change Intelligence**: Compares incoming requests against immutable approved scope baselines (`scope_versions`) to classify additions, modifications, removals, clarifications, and contradictions.

## Architectural Layering

- `src/app/`: Next.js App Router pages, layouts, and thin API route handlers.
- `src/components/`: UI primitives (`ui/`), shell (`layout/`), and domain preview views.
- `src/features/`: Feature-scoped module boundaries enabling independent two-developer work.
- `src/services/`: Business orchestration (`ScopeGuardAIService`, `ProjectService`, `MeetingService`, `RequirementService`, `ScopeService`).
- `src/repositories/`: Data access interfaces and Supabase repository adapters.
- `src/lib/`: Cross-cutting infrastructure (`supabase/`, `ai/`, `transcription/`, `validations/`, `security/`, `constants/`).
- `supabase/`: PostgreSQL migrations, RLS policies, and local config.
