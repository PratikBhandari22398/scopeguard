# ScopeGuard — Database Schema & RLS Reference

## 1. Entity Relationship Diagram

```mermaid
erDiagram
  organizations ||--o{ organization_members : has
  organizations ||--o{ organization_invitations : issues
  organizations ||--o{ projects : owns
  profiles ||--o{ organization_members : joins
  projects ||--o{ project_members : assigns
  projects ||--o{ meetings : contains
  projects ||--o{ requirements : tracks
  projects ||--o{ decisions : records
  projects ||--o{ scope_versions : baselines
  projects ||--o{ scope_changes : detects
  projects ||--o{ scope_approvals : logs
  projects ||--o{ deliverables : defines
  projects ||--o{ action_items : tracks
  projects ||--o{ clarification_questions : asks
  meetings ||--o{ meeting_sources : stores
  meetings ||--o{ ai_extraction_runs : runs
  ai_extraction_runs ||--o{ requirements : extracts
  requirements ||--o{ requirement_evidence : anchors
  requirements ||--o{ requirement_reviews : audits
  decisions ||--o{ decision_history : logs
  deliverables ||--o{ acceptance_criteria : verifies
```

---

## 2. Core Tables & Relationships

| Table                      | Primary Key            | Key Foreign Keys                                                            | Purpose                                          |
| :------------------------- | :--------------------- | :-------------------------------------------------------------------------- | :----------------------------------------------- |
| `profiles`                 | `id` (`auth.users.id`) | —                                                                           | User profile metadata                            |
| `organizations`            | `id`                   | `created_by -> profiles`                                                    | Tenant boundary (`slug` unique)                  |
| `organization_members`     | `id`                   | `organization_id`, `user_id`                                                | Org roles (`owner`, `admin`, `member`, `viewer`) |
| `organization_invitations` | `id`                   | `organization_id`, `invited_by`                                             | Hashed-token team invitations                    |
| `projects`                 | `id`                   | `organization_id`, `active_scope_version_id`                                | Project workspaces                               |
| `project_members`          | `id`                   | `project_id`, `user_id`                                                     | Project roles (`lead`, `editor`, `viewer`)       |
| `meetings`                 | `id`                   | `organization_id`, `project_id`                                             | Meetings & normalized transcripts                |
| `meeting_sources`          | `id`                   | `organization_id`, `project_id`, `meeting_id`                               | Uploaded files in `meeting-sources` Storage      |
| `ai_extraction_runs`       | `id`                   | `organization_id`, `project_id`, `meeting_id`                               | Gemini execution & token logs                    |
| `requirements`             | `id`                   | `organization_id`, `project_id`, `source_meeting_id`                        | Extracted/reviewed requirements (`REQ-NNN`)      |
| `requirement_evidence`     | `id`                   | `requirement_id`, `meeting_id`                                              | Verbatim transcript quotes + speaker/timestamp   |
| `requirement_reviews`      | `id`                   | `requirement_id`, `reviewed_by`                                             | Human review audit history                       |
| `decisions`                | `id`                   | `organization_id`, `project_id`, `meeting_id`, `requirement_id`             | Project decisions & rationale                    |
| `decision_history`         | `id`                   | `organization_id`, `project_id`, `decision_id`                              | Append-only decision state transitions           |
| `scope_versions`           | `id`                   | `organization_id`, `project_id`                                             | Immutable scope baseline snapshots               |
| `scope_changes`            | `id`                   | `organization_id`, `project_id`, `base_version_id`, `target_requirement_id` | Detected scope deltas & impact                   |
| `scope_approvals`          | `id`                   | `organization_id`, `project_id`, `scope_version_id`, `scope_change_id`      | Formal baseline & scope change approval ledger   |
| `deliverables`             | `id`                   | `organization_id`, `project_id`, `requirement_id`                           | Deliverables, owners, due dates, progress %      |
| `acceptance_criteria`      | `id`                   | `organization_id`, `project_id`, `deliverable_id`                           | Verifiable acceptance checklist items            |
| `action_items`             | `id`                   | `organization_id`, `project_id`, `meeting_id`, `decision_id`                | Follow-up tasks, priorities, due dates           |
| `clarification_questions`  | `id`                   | `organization_id`, `project_id`, `requirement_id`, `meeting_id`             | Client Q&A tracking                              |

---

## 3. Important Indexes

- `idx_requirements_project_dedupe_unique`: Unique normalized `dedupe_key` per active project.
- `idx_requirement_evidence_unique_quote`: Prevents duplicate verbatim quotes per requirement.
- `idx_ai_extraction_runs_meeting_hash`: Transcript hash lookup for idempotent extraction reuse.
- `idx_ai_extraction_runs_one_active`: Partial unique index (`where status = 'processing'`) preventing concurrent runs on the same meeting.
- `idx_decisions_org_project`, `idx_decision_history_decision`, `idx_scope_changes_org_project_review`: Fast tenant-scoped queries.

---

## 4. Row-Level Security (RLS) & Helper Functions

- RLS is enabled on **all** application tables.
- Membership & role helpers: `is_org_member(uuid)`, `is_project_member(uuid)`, `has_org_role(uuid, org_member_role[])`, `can_write_project(uuid)`, `can_admin_project(uuid)`.
- **Client Approval Protection**: `trg_requirements_protect_client_approval` blocks direct updates to `requirements.client_approval_status` unless `scopeguard.allow_client_approval_update = 'on'` is set inside `lock_scope_version_with_approval` or `review_scope_change_tx`.
- **Append-Only Decision History**: `decision_history` exposes `SELECT` and `INSERT` policies only (no `UPDATE` or `DELETE` policy).

---

## 5. Transactional RPCs

- `create_organization_with_owner(org_name, org_slug, org_type, org_size, org_purpose)`
- `accept_organization_invitation(raw_token_hash)`
- `lock_scope_version_with_approval(target_project_id, version_label, snapshot, approval_notes)`
- `review_scope_change_tx(target_change_id, next_review_status, next_notes)`

---

## 6. Migration History

1. `20261206000001_initial_schema.sql` — Base enums, tables, triggers.
2. `20261206000002_multi_tenant_rbac_and_project_access.sql` — RLS policies and RBAC helpers.
3. `20261206000003_org_onboarding_and_invitations.sql` — Onboarding & invitation RPCs.
4. `20261206000004_core_project_management.sql` — Project management extensions.
5. `20261206000005_meeting_management_and_transcript_ingestion.sql` — Meetings, `meeting_sources`, Storage bucket.
6. `20261206000006_ai_requirement_extraction.sql` — `ai_extraction_runs`, `requirements`, `requirement_evidence`, `requirement_reviews`.
7. `20261207000007_step6_hardening_and_mvp_intelligence.sql` — Step 6 trigger/index hardening + Steps 7–9 columns, `decision_history`, scope RPCs, and org RLS guards.
