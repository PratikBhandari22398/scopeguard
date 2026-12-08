# ScopeGuard — API Reference

All routes under `src/app/api/` enforce JSON/FormData Zod validation and return standardized JSON error envelopes (`{ error: { code, message } }`).

## Authentication & Authorization Rules

- **Public**: `GET /api/health`
- **Authenticated User (No Org Required)**: `/api/profile`, `/api/organizations`, `/api/organizations/switch`, `/api/organizations/invitations/accept`, `/api/auth/logout`
- **Active Organization Required (`requireActiveOrgApiAuth`)**: All project, meeting, requirement, decision, scope, deliverable, action item, and brief endpoints.
- **Role Guards**: `viewer` is blocked (`403`) on all mutations and AI endpoints; `owner`/`admin`/project `lead` required for baseline locking and scope approval.

---

## Endpoints

### Health & Auth

| Method      | Path               | Auth    | Purpose                                                                          |
| :---------- | :----------------- | :------ | :------------------------------------------------------------------------------- |
| `GET`       | `/api/health`      | Public  | Service readiness (`supabaseConfigured`, `geminiConfigured`, `appUrlConfigured`) |
| `POST`      | `/api/auth/logout` | Session | Sign out current Supabase session                                                |
| `GET/PATCH` | `/api/profile`     | User    | Read or update current user profile                                              |

### Organizations & Team

| Method         | Path                                                   | Auth        | Purpose                                                               |
| :------------- | :----------------------------------------------------- | :---------- | :-------------------------------------------------------------------- |
| `GET/POST`     | `/api/organizations`                                   | User        | List user orgs or create org (idempotent recovery for duplicate slug) |
| `POST`         | `/api/organizations/switch`                            | User        | Switch active organization cookie                                     |
| `GET`          | `/api/organizations/members`                           | Active Org  | List organization members                                             |
| `PATCH/DELETE` | `/api/organizations/members/[memberId]`                | Admin/Owner | Update role or remove member                                          |
| `GET/POST`     | `/api/organizations/invitations`                       | Admin/Owner | List or create team invitations                                       |
| `POST`         | `/api/organizations/invitations/accept`                | User        | Accept invitation via hashed token                                    |
| `POST`         | `/api/organizations/invitations/[invitationId]/resend` | Admin/Owner | Regenerate/resend invite                                              |
| `DELETE`       | `/api/organizations/invitations/[invitationId]`        | Admin/Owner | Revoke invite                                                         |

### Projects & Meetings

| Method             | Path                                   | Auth       | Purpose                                                 |
| :----------------- | :------------------------------------- | :--------- | :------------------------------------------------------ |
| `GET/POST`         | `/api/projects`                        | Active Org | List or create projects                                 |
| `GET/PATCH/DELETE` | `/api/projects/[projectId]`            | Active Org | Project detail, update/archive, delete                  |
| `GET/POST/DELETE`  | `/api/projects/[projectId]/members`    | Active Org | Manage project-level roles (`lead`, `editor`, `viewer`) |
| `GET/POST`         | `/api/meetings`                        | Active Org | Organization meetings list or create                    |
| `POST`             | `/api/meetings/upload`                 | Write Role | Create meeting with uploaded transcript                 |
| `GET/POST`         | `/api/projects/[projectId]/meetings`   | Active Org | Project meetings list or create                         |
| `GET/PATCH/DELETE` | `/api/meetings/[meetingId]`            | Active Org | Meeting detail, update, soft delete                     |
| `POST`             | `/api/meetings/[meetingId]/sources`    | Write Role | Upload transcript/document to `meeting-sources` Storage |
| `PUT`              | `/api/meetings/[meetingId]/transcript` | Write Role | Save/update pasted transcript text                      |

### AI & Requirements

| Method             | Path                                         | Auth       | Purpose                                                                               |
| :----------------- | :------------------------------------------- | :--------- | :------------------------------------------------------------------------------------ |
| `GET/POST`         | `/api/meetings/[meetingId]/analyze`          | Write Role | Fetch extraction runs or run Gemini requirement extraction                            |
| `POST`             | `/api/ai/extract-requirements`               | Write Role | Trigger requirement extraction by `meetingId`                                         |
| `GET`              | `/api/requirements`                          | Active Org | Paginated org requirements (`page`, `pageSize`, `category`, `reviewStatus`, `search`) |
| `GET`              | `/api/projects/[projectId]/requirements`     | Active Org | Project requirements list                                                             |
| `GET/PATCH/DELETE` | `/api/requirements/[requirementId]`          | Active Org | Requirement detail with evidence/reviews, edit, or soft delete                        |
| `POST`             | `/api/requirements/[requirementId]/evidence` | Write Role | Attach manual evidence quote                                                          |
| `POST`             | `/api/requirements/[requirementId]/review`   | Write Role | Human review (`confirm`, `reject`, `mark_unclear`)                                    |

### Decisions (Step 7)

| Method             | Path                                          | Auth               | Purpose                                                  |
| :----------------- | :-------------------------------------------- | :----------------- | :------------------------------------------------------- |
| `GET`              | `/api/decisions`                              | Active Org         | List org decisions + lifecycle stats                     |
| `GET/POST`         | `/api/projects/[projectId]/decisions`         | Active Org / Write | List or create decision (records `decision_history`)     |
| `POST`             | `/api/projects/[projectId]/decisions/extract` | Write Role         | Extract grounded decisions via Gemini                    |
| `GET/PATCH/DELETE` | `/api/decisions/[decisionId]`                 | Active Org / Write | Fetch with history, transition lifecycle, or soft delete |

### Scope Baselines & Changes (Step 8)

| Method     | Path                                       | Auth               | Purpose                                                                  |
| :--------- | :----------------------------------------- | :----------------- | :----------------------------------------------------------------------- |
| `GET`      | `/api/scope-changes`                       | Active Org         | List org scope changes                                                   |
| `GET/POST` | `/api/projects/[projectId]/scope-versions` | Active Org / Admin | List versions & approvals, or lock immutable baseline                    |
| `GET`      | `/api/projects/[projectId]/scope-changes`  | Active Org         | List project scope changes                                               |
| `POST`     | `/api/ai/analyze-scope`                    | Write Role         | Compare incoming text/meeting/requirements vs locked baseline via Gemini |
| `POST`     | `/api/scope-changes/[changeId]/review`     | Write / Admin      | Review or approve/reject scope change via `review_scope_change_tx`       |

### Deliverables, Action Items & Brief (Step 9)

| Method           | Path                                             | Auth               | Purpose                                                                    |
| :--------------- | :----------------------------------------------- | :----------------- | :------------------------------------------------------------------------- |
| `GET`            | `/api/deliverables`                              | Active Org         | List org deliverables                                                      |
| `GET/POST`       | `/api/projects/[projectId]/deliverables`         | Active Org / Write | List or create deliverable with acceptance criteria                        |
| `PATCH/DELETE`   | `/api/deliverables/[deliverableId]`              | Write Role         | Update deliverable, toggle/add criteria (syncs `progress_percent`), delete |
| `GET`            | `/api/action-items`                              | Active Org         | List org action items (with `isOverdue`)                                   |
| `GET/POST`       | `/api/projects/[projectId]/action-items`         | Active Org / Write | List or create action item                                                 |
| `PATCH/DELETE`   | `/api/action-items/[itemId]`                     | Write Role         | Update status/assignee/due date or delete                                  |
| `POST`           | `/api/meetings/[meetingId]/extract-action-items` | Write Role         | Extract grounded action items from meeting transcript via Gemini           |
| `GET`            | `/api/projects/[projectId]/brief`                | Active Org         | Generate live dynamic project brief from DB records                        |
| `GET/POST/PATCH` | `/api/projects/[projectId]/clarifications`       | Active Org / Write | List, create, or answer client clarification questions                     |
