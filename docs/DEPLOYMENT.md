# ScopeGuard — Deployment Guide (Vercel + Supabase)

## 1. Production Deployment Architecture

```mermaid
flowchart LR
  User["User Browser"] --> Vercel["Vercel Edge & Next.js Serverless Runtime"]
  Vercel --> SupabaseAuth["Supabase Auth & PostgreSQL (RLS)"]
  Vercel --> SupabaseStorage["Supabase Storage (meeting-sources)"]
  Vercel --> Gemini["Google Gemini API (Server-Only)"]
```

---

## 2. Supabase Configuration

1. Ensure migrations `20261206000001` through `20261207000007` are applied in **Supabase Dashboard → SQL Editor**.
2. Confirm **Authentication → URL Configuration** includes your production Vercel domain (`https://your-domain.vercel.app`) in **Site URL** and **Redirect URLs** (`https://your-domain.vercel.app/auth/callback`).
3. Confirm the `meeting-sources` Storage bucket exists and is private.

---

## 3. Vercel Environment Variables

Configure these in **Vercel Project Settings → Environment Variables**:

- `NEXT_PUBLIC_APP_URL` = `https://your-domain.vercel.app`
- `NEXT_PUBLIC_SUPABASE_URL` = your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = your Supabase publishable/anon key
- `GEMINI_API_KEY` = your Google Gemini API key _(Server-only)_
- `GEMINI_MODEL` = `gemini-3.5-flash-lite` _(or desired Gemini model)_
- `SUPABASE_SERVICE_ROLE_KEY` = _(optional, only if automated invite emails/admin actions are needed)_

---

## 4. Build & Deployment Verification

1. Push branch / merge to `main` (or deploy via Vercel CLI `vercel --prod`).
2. Verify `/api/health` returns `200 OK` with `"supabaseConfigured": true` and `"geminiConfigured": true`.
3. Verify `/`, `/login`, and `/register` load without console errors, and sign in to verify `/dashboard`.

---

## 5. Troubleshooting

- **Auth redirect mismatch**: Verify `NEXT_PUBLIC_APP_URL` matches your Vercel domain and `/auth/callback` is whitelisted in Supabase Auth Redirect URLs.
- **AI extraction `503`**: Verify `GEMINI_API_KEY` is set in Vercel Server Environment Variables and redeploy.
- **Database permission error**: Verify migration `20261207000007_step6_hardening_and_mvp_intelligence.sql` ran completely including `GRANT` statements.
