# Data Dictionary

| Table                     | Purpose                                    | Key Constraints / Enums                                                                                     |
| ------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `profiles`                | Mirror of `auth.users` identity            | PK `id` references `auth.users(id)`                                                                         |
| `organizations`           | Multi-tenant workspace boundary            | Unique `slug`                                                                                               |
| `organization_members`    | User membership & role                     | `org_member_role`: `owner`, `admin`, `member`, `viewer`                                                     |
| `projects`                | Client engagement container                | `project_status`: `active`, `paused`, `completed`, `archived`; `deleted_at` soft delete                     |
| `project_members`         | Project-level role assignment              | `project_member_role`: `lead`, `editor`, `viewer`; unique `(project_id, user_id)`                           |
| `project_sources`         | Configured transcript/meeting inputs       | `project_source_type`                                                                                       |
| `meetings`                | Uploaded/processed meeting records         | `meeting_status`                                                                                            |
| `requirements`            | Extracted or authored requirements         | `requirement_status`, `evidence_availability`, `approval_status`                                            |
| `requirement_evidence`    | Verbatim quotes & timestamps               | FK to `requirements` & `meetings`                                                                           |
| `decisions`               | Chronological project decision memory      | `decision_status` + `supersedes_decision_id`                                                                |
| `deliverables`            | Tangible scope outputs                     | `approval_status`                                                                                           |
| `acceptance_criteria`     | Verifiable checklist items                 | Boolean `is_met`, `verified_by`                                                                             |
| `action_items`            | Follow-up tasks                            | `action_item_status`                                                                                        |
| `scope_versions`          | Immutable scope baseline snapshots         | Trigger blocks updates once `locked_at` is set                                                              |
| `scope_changes`           | Detected baseline deltas                   | `scope_change_classification` (`added`, `modified`, `removed`, `clarification`, `contradiction`, `pending`) |
| `scope_approvals`         | Audit log of approvals/rejections          | Retains `decided_by`, `decided_at`, `decision_notes`                                                        |
| `clarification_questions` | Client questions for missing/unclear items | `clarification_status`                                                                                      |
