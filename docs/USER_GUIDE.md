# ScopeGuard — User Guide

## 1. Getting Started (Signup, Login & Onboarding)

1. Open `/register` to create your account and verify your email via the link sent to your inbox.
2. Sign in at `/login`.
3. On your first visit, complete **Organization Onboarding** (`/onboarding`) by entering your workspace name, URL slug, type, size, and purpose.

## 2. Projects & Meetings

1. Go to **Projects** (`/projects`) and click **Create Project**.
2. Open your project workspace and switch to the **Meetings** tab.
3. Click **Add Meeting** to paste a transcript or upload `.txt`, `.md`, `.vtt`, `.srt`, `.docx`, or `.json` files.

## 3. Extracting & Reviewing Requirements

1. Open a meeting and click **Analyze Transcript** to extract requirements, deadlines, deliverables, and contradictions via Gemini.
2. Open **Requirements** (or the project's **Requirements** tab) to inspect each `REQ-NNN` item, verify its verbatim speaker quote and timestamp, and click **Confirm**, **Reject**, or **Mark Unclear**.

## 4. Decisions

1. Open **Decisions** (or the project's **Decisions** tab).
2. Click **Add Decision** to record an agreement manually, or **Extract with Gemini** to pull grounded decisions from transcripts/requirements.
3. Transition decisions (`Accept`, `Reject`, `Mark Superseded`, `Reopen as Proposed`) — every change is recorded in **Decision History**.

## 5. Scope Changes & Baselines

```mermaid
flowchart TD
  Lock["Admin Locks Approved Scope Baseline (v1.0)"] --> Compare["Paste New Request or Select Meeting"]
  Compare --> Analyze["Click Review Changes (Gemini Comparison)"]
  Analyze --> Classify["Classified: Added / Modified / Removed / Clarification / Contradiction"]
  Classify --> Decision["Approve, Reject, or Request Clarification"]
  Decision --> Audit["Recorded in scope_approvals & Updates Requirement Client Approval"]
```

## 6. Deliverables & Acceptance Criteria

```mermaid
flowchart TD
  CreateDel["Add Deliverable (Owner, Due Date, Requirement Link)"] --> AddAC["Add Acceptance Criteria Checklist"]
  AddAC --> Toggle["Check Off Criteria as Verified"]
  Toggle --> Progress["Progress % Automatically Recalculated & Saved"]
```

## 7. Action Items

```mermaid
stateDiagram-v2
  [*] --> open
  open --> in_progress
  open --> blocked
  in_progress --> blocked
  in_progress --> completed
  blocked --> in_progress
  completed --> [*]
```

- Create action items manually or click **Extract from Meeting** on a meeting with a transcript. Items past their due date automatically display an **Overdue** badge until completed.

## 8. Living Project Brief & Clarifications

```mermaid
flowchart LR
  DB["Live DB: Requirements + Baseline + Decisions + Deliverables + Actions + Clarifications"] --> BriefSvc["ProjectBriefService"]
  BriefSvc --> BriefUI["Living Project Brief + Print / PDF Export"]
```

- Open **Project Brief** (`/project-brief` or the project's **Project Brief** tab) to view the live summary, add **Client Clarification Questions**, record client answers, or export via **Print / Export PDF**.
