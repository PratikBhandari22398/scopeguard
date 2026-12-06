# End-to-End (E2E) Tests

This directory holds end-to-end browser verification specifications for ScopeGuard.

## Planned Tooling

Playwright (`@playwright/test`) is the planned E2E runner once Phase 2 (Supabase Auth + DB persistence) is active in CI preview environments.

## Planned Critical Journeys

1. Authenticated sign-in and organization workspace selection.
2. Create project -> upload transcript -> review extracted requirements -> verify evidence quote.
3. Lock baseline scope v1.0 -> upload follow-up meeting -> classify scope change -> client approval -> immutable v2.0 creation.
