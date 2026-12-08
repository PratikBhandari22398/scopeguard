# ScopeGuard — Project Directory Structure

```text
scopeguard/
├── docs/                           # Architecture, API, Database, Security, Audit & User Guides
│   └── assets/                     # Verified application screenshots (home-1440, home-390, login-1440, login-390)
├── public/                         # Static icons & assets
├── scripts/                        # check-env.ts, smoke-gemini.ts, validate-project.ts
├── src/
│   ├── app/
│   │   ├── (auth)/                 # Login, Register, Forgot Password, Reset Password, Verify Email
│   │   ├── (dashboard)/            # Dashboard, Projects, Meetings, Requirements, Decisions, Scope Changes, Deliverables, Action Items, Project Brief, Settings
│   │   ├── api/                    # Authenticated REST Route Handlers
│   │   ├── auth/callback/          # Supabase Auth PKCE callback
│   │   ├── invite/[token]/         # Organization invitation acceptance
│   │   ├── onboarding/             # Organization onboarding page
│   │   ├── globals.css             # Tailwind v4 tokens & handcrafted editorial utilities
│   │   ├── layout.tsx              # Root layout & Google Fonts
│   │   └── page.tsx                # Public editorial homepage
│   ├── components/
│   │   ├── action-items/           # Action items views & project tab
│   │   ├── auth/                   # Auth forms & profile settings
│   │   ├── dashboard/              # Dashboard overview components
│   │   ├── decisions/              # Decision log views, history & project tab
│   │   ├── deliverables/           # Deliverables & acceptance criteria views
│   │   ├── layout/                 # AppShell, Sidebar, Topbar, MobileNavDrawer, PageHeader
│   │   ├── meetings/               # Meeting creation, transcript viewer, Gemini analysis panel
│   │   ├── organizations/          # Onboarding form & team management
│   │   ├── projects/               # Projects list, create dialog, tabbed workspace
│   │   ├── requirements/           # Requirements registry, detail panel, review controls
│   │   ├── scope-changes/          # Baseline locking, comparison & review views
│   │   ├── shared/                 # ScopeGuardLogo, StatCard, ProjectBriefView, Empty/Error/Loading states
│   │   └── ui/                     # Button, Card, Badge, Input, Select, Textarea
│   ├── config/                     # app.config.ts navigation & upload limits
│   ├── lib/
│   │   ├── ai/                     # GeminiClient, providers, prompts & Zod schemas
│   │   ├── auth/                   # Session resolver & API auth guards
│   │   ├── constants/              # Status & badge metadata
│   │   ├── security/               # Env validation, sanitization, upload validation, rate limiting
│   │   ├── supabase/               # Browser, server, middleware clients & generated DB types
│   │   ├── utils/                  # API response helpers, domain error mapper, formatters
│   │   └── validations/            # Zod schemas for all domains
│   ├── repositories/               # Typed Supabase data access layer
│   ├── services/                   # Domain business logic & RBAC enforcement
│   └── types/                      # Domain TypeScript types
├── supabase/
│   └── migrations/                 # Sequential PostgreSQL & RLS migrations (000001-000007)
└── tests/
    ├── integration/                # API contract & route tests
    └── unit/                       # Service, validation, AI schema & UI component tests
```
