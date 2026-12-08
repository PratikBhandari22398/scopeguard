# ScopeGuard — Authentication Architecture

## 1. Authentication & Workspace Lifecycle Diagram

```mermaid
flowchart TD
  Register["Signup (/register)"] --> Verify["Email Verification (/verify-email -> /auth/callback)"]
  Verify --> Login["Sign In (/login)"]
  Login --> Session["Supabase HTTP-Only Cookie Session (middleware.ts)"]
  Session --> CheckOrg{"Has Organization Membership?"}
  CheckOrg -- No --> Onboard["Workspace Onboarding (/onboarding)"]
  Onboard --> CreateRPC["RPC create_organization_with_owner"]
  CreateRPC --> ActiveOrg["Set Active Org Context"]
  CheckOrg -- Yes --> ActiveOrg
  ActiveOrg --> CheckProj["Project Membership & Role Check"]
  CheckProj --> Workspace["Authorized Workspace Access"]
```

---

## 2. Implementation Details

- **Session Refresh**: `src/middleware.ts` delegates to `src/lib/supabase/middleware.ts`, keeping Supabase SSR cookies synchronized on every request.
- **Server Auth Context**: `src/lib/auth/session.ts` (`getServerAuthContext()`) resolves the authenticated user, profile, organization memberships, and active organization cookie.
- **API Auth Guards**: `src/lib/auth/api-guard.ts` provides `requireApiAuth()` and `requireActiveOrgApiAuth()` returning `401` when unauthenticated, `403` when no organization is active, or `503` when Supabase is unconfigured.
- **Idempotent Onboarding**: `OrganizationService.createOrganization()` recovers existing owner organizations on duplicate slug (`23505`) instead of leaving users stuck.

---

**Related**: [RBAC.md](RBAC.md) · [SECURITY.md](SECURITY.md) · [FLOW_DIAGRAMS.md](FLOW_DIAGRAMS.md)
