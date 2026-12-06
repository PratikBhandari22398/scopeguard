# Local Setup Guide

## Prerequisites

- Node.js `>= 20.11.0` (recommended: Node 22 LTS or 24 LTS)
- npm `>= 10`
- Git
- (Optional for Phase 2+) Supabase CLI & Docker

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/PratikBhandari22398/scopeguard.git
   cd scopeguard
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create `.env.local` from `.env.example`:
   ```bash
   cp .env.example .env.local
   ```
4. Check environment readiness:
   ```bash
   npm run check:env
   ```
5. Run the development server:
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`.

## Verification Commands

```bash
npm run lint
npm run typecheck
npm test
npm run validate:project
npm run build
```
