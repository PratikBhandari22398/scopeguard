# Coding Standards

## TypeScript & Validation

- `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`.
- Validate all API payloads and AI-generated JSON using Zod schemas (`src/lib/validations/` and `src/lib/ai/schemas.ts`).
- Keep AI confidence, evidence availability, human review status, and client approval status as separate properties.

## Layer Boundaries

- `src/app/**/page.tsx`: Server/Client route composition only; no direct SQL or OpenRouter calls.
- `src/app/api/**/route.ts`: Request parsing, Zod validation, auth check, service invocation.
- `src/services/`: Business logic and orchestration.
- `src/repositories/`: Supabase database access.
- `src/lib/`: Pure helpers, AI/transcription adapters, security checks, validation schemas.

## UI & Styling Rules

- Follow the warm editorial palette defined in `src/app/globals.css`.
- **Never** use blue, navy, cyan, neon, or futuristic glow effects.
- Use native `<dialog>` (`ModalDialog`) for modals and accessible form labeling (`<label htmlFor>` + `aria-describedby` + `aria-invalid`).
- Always label demo/sample data and planned features honestly.
