# ScopeGuard — Frontend Architecture

## 1. Frontend Architecture Diagram

```mermaid
flowchart TD
  AppRouter["Next.js 16 App Router (src/app/)"] --> Public["Public Landing Page (/)"]
  AppRouter --> AuthGroup["Auth Routes (src/app/(auth)/)"]
  AppRouter --> Onboard["Onboarding & Invites (/onboarding, /invite/[token])"]
  AppRouter --> DashGroup["Protected Dashboard Routes (src/app/(dashboard)/)"]
  DashGroup --> AppShell["AppShell (Sidebar, Topbar, MobileNavDrawer)"]
  AppShell --> Pages["Server Pages (SSR Data Fetch via Services)"]
  Pages --> ClientViews["Interactive Client Views & Dialogs (src/components/)"]
  ClientViews --> Forms["React Hook Form + Zod Validation"]
  ClientViews --> ApiClient["Fetch API Client (/api/*)"]
```

---

## 2. Route Groups & Protected Pages

- **Public**: `/` (`src/app/page.tsx`) — Handcrafted editorial landing page.
- **Auth Group (`src/app/(auth)/`)**: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` wrapped in split editorial `AuthLayout`.
- **Onboarding & Invites**: `/onboarding` and `/invite/[token]` enforce Supabase user session and handle idempotent workspace setup.
- **Dashboard Group (`src/app/(dashboard)/`)**: `/dashboard`, `/projects`, `/projects/[projectId]`, `/meetings`, `/projects/[projectId]/meetings/[meetingId]`, `/requirements`, `/decisions`, `/scope-changes`, `/deliverables`, `/action-items`, `/project-brief`, `/settings`, `/settings/profile`, `/settings/team`.

## 3. Design System & Component Primitives (`src/components/ui/`)

- **Tokens (`src/app/globals.css`)**: Warm cream dotted canvas (`#F7F6F2`), crisp 2px charcoal borders (`#252724`), soft offset shadows (`shadow-editorial`), and lavender accents (`#DCD1FA`).
- **Primitives**: `Button`, `Card`, `Badge`, `Input`, `Select`, `Textarea`, `StatCard`, `ScopeGuardLogo`, `PageHeader`, `EmptyState`, `ErrorState`, `LoadingState`.

---

**Related**: [ARCHITECTURE.md](ARCHITECTURE.md) · [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) · [PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)
