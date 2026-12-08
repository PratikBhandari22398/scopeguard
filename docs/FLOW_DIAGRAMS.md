# ScopeGuard — Product and Engineering Flow Diagrams

These Mermaid diagrams explain the main user journeys and backend workflows. They are conceptual documentation; source code, migrations, authorization helpers, and database constraints remain authoritative.

## 1. End-to-end product journey
```mermaid
flowchart TD
 A[Sign up / sign in] --> B[Create or join workspace]
 B --> C[Create project]
 C --> D[Add meeting and transcript]
 D --> E[Run AI analysis]
 E --> F[Review requirements and evidence]
 F --> G[Record decisions and clarifications]
 G --> H[Prepare and lock scope baseline]
 H --> I[Compare new request]
 I --> J{Scope delta?}
 J -->|No| K[Record clarification / existing scope]
 J -->|Yes| L[Assess impact]
 L --> M[Authorized approval workflow]
 K --> N[Refresh project brief]
 M --> O[Update delivery plan]
 O --> N
```

## 2. Registration and workspace onboarding
```mermaid
flowchart TD
 A[Register] --> B{Email verified?}
 B -->|No| C[Verify email] --> D[Sign in]
 B -->|Yes| D[Sign in]
 D --> E{Organization membership exists?}
 E -->|Yes| F[Open workspace]
 E -->|No| G{Create or join?}
 G -->|Create| H[Submit workspace details] --> I[Create organization and owner membership] --> F
 G -->|Join| J[Open invitation] --> K[Validate and accept invitation] --> F
```

## 3. Project access and RBAC
```mermaid
flowchart TD
 A[Open project] --> B[Resolve session]
 B --> C{Authenticated?}
 C -->|No| D[401 / login]
 C -->|Yes| E[Resolve organization membership]
 E --> F{Member?}
 F -->|No| G[403 / not found]
 F -->|Yes| H[Resolve project role]
 H --> I{Action permitted?}
 I -->|No| J[403 Forbidden]
 I -->|Yes| K[Run service under user session]
 K --> L[RLS filters records]
```

## 4. Meeting and transcript ingestion
```mermaid
flowchart TD
 A[Create meeting] --> B[Paste transcript or select file]
 B --> C[Check file type, size and project access]
 C --> D{Valid?}
 D -->|No| E[Show validation error]
 D -->|Yes| F[Upload to private Storage]
 F --> G[Parse and normalize transcript]
 G --> H[Persist transcript and meeting metadata]
 H --> I[Ready for analysis]
```

## 5. Gemini extraction sequence
```mermaid
sequenceDiagram
 actor User
 participant UI as Meeting UI
 participant API as Analyze API
 participant Svc as Extraction service
 participant AI as Gemini API
 participant DB as Supabase
 User->>UI: Start analysis
 UI->>API: Authenticated request
 API->>Svc: Validate meeting and transcript access
 Svc->>Svc: Normalize, hash and chunk source
 Svc->>AI: Structured extraction request
 AI-->>Svc: Candidate items and quotes
 Svc->>Svc: Zod validation and quote grounding
 Svc->>Svc: Deduplicate and detect contradictions
 Svc->>DB: Save run, requirements and evidence
 DB-->>UI: Persisted result
 UI-->>User: Review extracted items
```

## 6. Evidence verification
```mermaid
flowchart TD
 A[Candidate quote] --> B{Exact source match?}
 B -->|Yes| C[Verified verbatim evidence]
 B -->|No| D[Check permitted whitespace normalization]
 D --> E{Normalized match?}
 E -->|Yes| F[Record normalized match status]
 E -->|No| G[Mark unverified; do not claim proof]
 C --> H[Retain speaker and time context when present]
 F --> H
```

## 7. Human review lifecycle
```mermaid
stateDiagram-v2
 [*] --> Pending
 Pending --> Confirmed: Reviewer confirms
 Pending --> Rejected: Reviewer rejects
 Pending --> NeedsClarification: More context needed
 NeedsClarification --> Pending: Context supplied
```
Human review does not automatically mean client approval.

## 8. Decision lifecycle
```mermaid
stateDiagram-v2
 [*] --> Proposed
 Proposed --> Accepted: Decision owner accepts
 Proposed --> Rejected: Decision owner rejects
 Accepted --> Superseded: Later decision replaces it
 Rejected --> Proposed: New proposal explicitly created
```

## 9. Scope baseline locking
```mermaid
flowchart TD
 A[Reviewed project requirements] --> B[Prepare baseline snapshot]
 B --> C[Authorized review]
 C --> D{Ready to lock?}
 D -->|No| E[Revise / resolve questions] --> B
 D -->|Yes| F[Transactional baseline lock]
 F --> G[Create immutable scope version]
 G --> H[Set active baseline and record approval]
```

## 10. Incoming scope change assessment
```mermaid
flowchart TD
 A[New request / meeting evidence] --> B[Load active baseline]
 B --> C[Compare request with agreed scope]
 C --> D[Classify add / modify / remove / clarify / conflict]
 D --> E[Assess effort, timeline, cost and dependencies]
 E --> F[Label certainty: measured / estimated / unknown]
 F --> G[Authorized reviewer checks evidence]
 G --> H{Decision}
 H -->|Approve| I[Record approval transaction]
 H -->|Reject| J[Record rejection; retain active baseline]
 H -->|Need info| K[Create clarification question]
 I --> L[Update governed delivery plan]
```

## 11. Deliverable and acceptance progress
```mermaid
flowchart TD
 A[Create deliverable] --> B[Assign owner and due date]
 B --> C[Define acceptance criteria]
 C --> D[Complete delivery work]
 D --> E[Update criteria status]
 E --> F[Recalculate persisted progress]
 F --> G{Complete?}
 G -->|No| D
 G -->|Yes| H[Mark deliverable complete]
```

## 12. Action item lifecycle
```mermaid
stateDiagram-v2
 [*] --> Open
 Open --> InProgress: Work starts
 Open --> Blocked: Dependency blocks
 InProgress --> Blocked: Blocker found
 Blocked --> InProgress: Blocker resolved
 InProgress --> Completed: Work finished
 Open --> Cancelled: Explicit cancellation
 InProgress --> Cancelled: Explicit cancellation
```

## 13. Living project brief aggregation
```mermaid
flowchart LR
 P[Project metadata] --> A[Brief aggregation service]
 R[Requirements and review] --> A
 D[Decision log] --> A
 S[Active scope and changes] --> A
 DL[Deliverables and progress] --> A
 T[Action items] --> A
 Q[Open clarifications] --> A
 A --> B[Current project brief]
 B --> C[View / print / export]
```

## 14. Deployment and release verification
```mermaid
flowchart TD
 A[Reviewed Git branch / PR] --> B[Format, typecheck, lint, tests, validation, build]
 B --> C{All checks pass?}
 C -->|No| D[Fix and rerun] --> B
 C -->|Yes| E[Configure hosting environment]
 E --> F[Verify Auth URLs and migration state]
 F --> G[Deploy intended branch]
 G --> H[HTTP, auth and workflow smoke tests]
 H --> I{Production verified?}
 I -->|No| J[Investigate / rollback]
 I -->|Yes| K[Record release URL and evidence]
```

## Diagram index
1. End-to-end product journey
2. Registration and workspace onboarding
3. Project access and RBAC
4. Meeting and transcript ingestion
5. Gemini extraction sequence
6. Evidence verification
7. Human review lifecycle
8. Decision lifecycle
9. Scope baseline locking
10. Incoming scope change assessment
11. Deliverable progress
12. Action item lifecycle
13. Living project brief
14. Deployment and release verification