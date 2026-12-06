# Folder Structure

```text
scopeguard/
├── .github/                  # GitHub Actions CI, PR/Issue templates, CONTRIBUTING, CODEOWNERS
├── docs/
│   ├── architecture/         # overview.md, folder-structure.md, frontend/backend/ai/integration docs
│   ├── api/                  # API overview and endpoint contracts
│   ├── database/             # PostgreSQL schema overview, ERD, data dictionary
│   ├── decisions/            # Architecture Decision Records (ADRs)
│   ├── development/          # setup.md, git-workflow.md, two-developer-workflow.md, coding-standards.md
│   ├── features/             # Feature specifications per intelligence module
│   └── security/             # security-baseline.md, authentication.md, data-privacy.md
├── public/                   # Static icons and image guidelines
├── scripts/                  # CLI environment & project validation scripts
├── supabase/                 # config.toml, migrations/, seed.sql
├── tests/                    # Unit, integration, and E2E test suites
└── src/
    ├── app/                  # Next.js App Router routes, layouts, loading/error boundaries, API handlers
    ├── components/           # ui/, layout/, shared/ (loading/empty/error/demo), and domain views
    ├── config/               # app.config.ts (brand, team, nav items, upload limits)
    ├── features/             # 13 independent feature module boundaries
    ├── hooks/                # Reusable React hooks (useDebounce, useDisclosure)
    ├── lib/                  # supabase/, ai/, transcription/, validations/, security/, constants/, utils/, data/
    ├── repositories/         # Data access interfaces & Supabase repository stubs
    ├── services/             # Application business logic services
    └── types/                # Shared TypeScript database and domain types
```
