# Entity Relationships

```mermaid
erDiagram
  organizations ||--o{ organization_members : has
  profiles ||--o{ organization_members : belongs_to
  organizations ||--o{ projects : owns
  projects ||--o{ project_members : assigns
  profiles ||--o{ project_members : participates_in
  projects ||--o{ project_sources : configures
  projects ||--o{ meetings : contains
  projects ||--o{ requirements : tracks
  meetings ||--o{ requirements : extracts
  requirements ||--o{ requirement_evidence : supported_by
  meetings ||--o{ requirement_evidence : quoted_from
  projects ||--o{ decisions : records
  meetings ||--o{ decisions : captures
  projects ||--o{ deliverables : produces
  requirements ||--o{ deliverables : linked_to
  deliverables ||--o{ acceptance_criteria : verified_by
  projects ||--o{ action_items : tracks
  projects ||--o{ scope_versions : snapshots
  projects ||--o{ scope_changes : detects
  scope_versions ||--o{ scope_changes : compared_against
  projects ||--o{ scope_approvals : logs
  projects ||--o{ clarification_questions : raises
```
