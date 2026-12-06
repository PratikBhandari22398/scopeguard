# Frontend Architecture

## Technology Stack

- **Next.js App Router** with React 19 and TypeScript (`strict: true`)
- **Tailwind CSS v4** with editorial design tokens defined in `src/app/globals.css`
- **shadcn/ui-compatible primitives** (`src/components/ui/`) + **Lucide React** icons
- **React Hook Form + Zod** for accessible client-side form validation

## Design System Rules

ScopeGuard uses a warm, editorial light palette (`#F7F6F2` canvas, `#FFFFFF` cards, `#F2F0E9` ivory, `#252724` charcoal ink, `#858B70` muted olive, `#DCE2D5` soft sage, `#C98268` muted terracotta). Blue, navy, cyan, neon, and glow effects are strictly disallowed.

## Accessibility Standards

- Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<aside>`) and skip-to-content link.
- Native `<dialog>` (`showModal()`) for modal dialogs and mobile navigation drawer so browser top-layer promotion, inert background, `Esc` dismissal, and focus restoration work reliably.
- Clear separation of demo/sample data banners (`DemoBanner`) from future live persistence.
