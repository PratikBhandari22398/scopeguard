# ScopeGuard — Role-Based Access Control (RBAC)

## 1. Roles Implemented in Codebase (`src/lib/supabase/types.ts`)

- **Organization Roles (`OrgMemberRole`)**: `owner`, `admin`, `member`, `viewer`
- **Project Roles (`ProjectMemberRole`)**: `lead`, `editor`, `viewer`

---

## 2. Permission Matrix

| Capability                                                                            | Org `owner` | Org `admin` | Project `lead` | Org `member` / Project `editor` |  `viewer`  |
| :------------------------------------------------------------------------------------ | :---------: | :---------: | :------------: | :-----------------------------: | :--------: |
| View projects, meetings, requirements, decisions, scope, deliverables, actions, brief |     Yes     |     Yes     |      Yes       |               Yes               |    Yes     |
| Manage organization settings & team invitations (`/settings/team`)                    |     Yes     |     Yes     |       No       |               No                |     No     |
| Create / archive projects                                                             |     Yes     |     Yes     | Project Admin  |          Yes (Create)           | No (`403`) |
| Add meetings, upload transcripts, run Gemini extraction                               |     Yes     |     Yes     |      Yes       |               Yes               | No (`403`) |
| Human review requirements (`confirm`, `reject`, `unclear`)                            |     Yes     |     Yes     |      Yes       |               Yes               | No (`403`) |
| Create & transition decisions                                                         |     Yes     |     Yes     |      Yes       |               Yes               | No (`403`) |
| Lock scope baseline (`lock_scope_version_with_approval`)                              |     Yes     |     Yes     |      Yes       |           No (`403`)            | No (`403`) |
| Formally approve scope change (`review_scope_change_tx`)                              |     Yes     |     Yes     |      Yes       |           No (`403`)            | No (`403`) |
| Manage deliverables, acceptance criteria, action items, clarifications                |     Yes     |     Yes     |      Yes       |               Yes               | No (`403`) |

---

## 3. Enforcement Layers

1. **UI Layer**: `Sidebar`, `MobileNavDrawer`, and workspace action controls hide admin/write controls from `viewer` users.
2. **Service Layer**: Domain services check `organizationRole === 'viewer'` and throw `403 Forbidden` before touching repositories.
3. **Database RLS & RPC Layer**: `is_org_member()`, `is_project_member()`, `can_write_project()`, and `can_admin_project()` enforce permissions inside PostgreSQL regardless of client state.

---

**Related**: [AUTHENTICATION.md](AUTHENTICATION.md) · [SECURITY.md](SECURITY.md) · [TEST_ACCOUNTS.md](TEST_ACCOUNTS.md)
