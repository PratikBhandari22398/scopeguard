# ScopeGuard — Role-Wise Test Accounts

## 1. Supported Roles in Codebase (`src/lib/supabase/types.ts`)

- **Organization Roles (`OrgMemberRole`)**: `owner`, `admin`, `member`, `viewer`
- **Project Roles (`ProjectMemberRole`)**: `lead`, `editor`, `viewer`

_(Note: `lead` is the codebase's project-level manager role.)_

## 2. Provisioning Status

| Role                  | Test Email                                  | Test Password                     | Access                                                                                             | Status                                                                                                            |
| :-------------------- | :------------------------------------------ | :-------------------------------- | :------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------- |
| Organization Owner    | `owner.test@scopeguard.local` _(template)_  | _Provision via `/register`_       | Full org settings, billing/admin, team invites, baseline lock & scope approval                     | **NOT PROVISIONED** (remote Supabase requires email verification; no `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`) |
| Organization Admin    | `admin.test@scopeguard.local` _(template)_  | _Provision via `/invite/[token]`_ | Manage projects, team invites, lock baselines, approve scope changes                               | **NOT PROVISIONED**                                                                                               |
| Project Lead (`lead`) | `lead.test@scopeguard.local` _(template)_   | _Provision via `/invite/[token]`_ | Lead assigned project, lock baselines, approve/reject scope changes                                | **NOT PROVISIONED**                                                                                               |
| Organization Member   | `member.test@scopeguard.local` _(template)_ | _Provision via `/invite/[token]`_ | Create meetings/requirements/decisions/deliverables/actions; cannot formally approve scope changes | **NOT PROVISIONED**                                                                                               |
| Organization Viewer   | `viewer.test@scopeguard.local` _(template)_ | _Provision via `/invite/[token]`_ | Strictly read-only across UI & APIs (`403 Forbidden` on writes); `/settings` hidden in sidebar     | **NOT PROVISIONED**                                                                                               |

## 3. How to Provision & Verify These Accounts

1. Register the **Owner** account at `/register` using a real inbox you control and complete email verification (`/verify-email` → `/auth/callback`).
2. Complete Organization Onboarding (`/onboarding`).
3. Open **Settings → Team** (`/settings/team`) and create invitations for `admin`, `member`, and `viewer` roles (invite links work even when SMTP is unconfigured).
4. Accept each invitation in an incognito browser session via `/invite/[token]` and assign a Project `lead` inside **Project → Settings → Members**.
5. **Security & RBAC Verification Note**: Even before live browser provisioning, server-side role enforcement (`viewer` `403`, `member` blocked from `lockBaseline`/`approve`, cross-org `404`) and unauthenticated `401` guards are verified by automated unit/integration tests (`29` files / `124` tests) and live `http://localhost:3001` API checks.
