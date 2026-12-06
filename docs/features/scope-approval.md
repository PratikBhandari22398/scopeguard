# Feature: Scope Approval & Immutable Versioning (Phase 8)

- **Core Tables**: `scope_versions`, `scope_approvals`
- **Statuses**: `draft`, `pending_review`, `approved`, `rejected`
- **Current Status**: Schema with `prevent_locked_scope_version_mutation()` trigger and repository interface scaffolded.

Ensures approved scope baselines cannot be silently overwritten and retains full audit trails (`decided_by`, `decided_at`, `decision_notes`).
