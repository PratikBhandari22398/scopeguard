# ScopeGuard Development Roadmap

## Status Legend

- **Implemented**: Built, tested, and operational today.
- **Scaffolded**: Structure, types, schemas, interfaces, migrations, and preview UI exist; external DB/AI credentials or final business logic pending.
- **Planned**: Scheduled for upcoming phases; not connected yet.

---

## PHASE 1: Project Foundation (Current)

- Repository, CI/CD, and two-developer workflow (**Implemented**)
- Layered Next.js App Router + TypeScript + Tailwind architecture (**Implemented**)
- Premium editorial dashboard UI foundation with sample data (**Implemented / Scaffolded**)
- PostgreSQL 16-table schema, RLS policies, and immutability triggers (**Scaffolded**)
- Supabase Auth & AI provider abstractions (**Scaffolded**)
- `GET /api/health` endpoint (**Implemented**)

## PHASE 2: Project Management (**Planned**)

- Supabase Auth sign-up/sign-in & organization onboarding
- Persistent organization and project CRUD via `SupabaseProjectRepository`
- Organization/project role enforcement (`owner`, `admin`, `member`, `viewer`)

## PHASE 3: Meeting Intelligence (**Planned**)

- Private Supabase Storage transcript & audio uploads
- Whisper-compatible audio transcription pipeline
- OpenRouter meeting summarization pipeline

## PHASE 4: Requirement Intelligence (**Planned**)

- OpenRouter structured requirement extraction
- Verbatim quote & speaker evidence mapping (`requirement_evidence`)
- Human review workflow separate from AI confidence

## PHASE 5: Decision Memory (**Planned**)

- Chronological decision extraction & superseding links
- Cross-meeting contradiction detection

## PHASE 6: Scope Intelligence (**Planned**)

- Approved scope baseline locking
- Semantic comparison against baseline (`added`, `modified`, `removed`, `clarification`, `contradiction`, `pending`)
- Impact estimation

## PHASE 7: Project Execution Support (**Planned**)

- Living Project Brief persistence & export
- Deliverables & acceptance criteria tracking
- Action items & client clarification generator

## PHASE 8: Approval and Versioning (**Planned**)

- Client & internal review approval workflow
- Immutable `scope_versions` creation & audit trail (`scope_approvals`)

## PHASE 9: Integrations (**Planned**)

- Supported Google Meet capabilities
- Additional communication platform integrations
