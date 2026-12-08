# ScopeGuard — Project Overview

## 1. What ScopeGuard Does

ScopeGuard is a project memory and scope protection workspace. It captures client meeting transcripts, extracts requirements and decisions anchored to verbatim speaker quotes, maintains an immutable audit history, locks approved scope baselines, and flags scope creep before unapproved work enters delivery.

---

## 2. Target Users

- **Software Agencies & Consultancies**: Prevent unbilled scope creep across multi-client engagements.
- **Freelancers & Independent Leads**: Keep a clear, evidence-backed record of what clients asked for and approved.
- **Project Leads & Delivery Managers**: Track deliverables, acceptance criteria, action items, and open client clarifications in one workspace.

---

## 3. Main Use Cases

1. **Meeting-to-Requirements**: Turn raw meeting notes or `.vtt`/`.srt`/`.docx` transcripts into structured requirements with verbatim quotes.
2. **Evidence-Backed Decision Tracking**: Record technical and commercial decisions with rationale, decision owner, and append-only history.
3. **Scope Baseline Protection**: Lock an approved scope version and compare new client requests or transcripts against it.
4. **Delivery & Follow-Up Execution**: Manage deliverables, acceptance criteria checklists, action items, and client clarification questions.
5. **Stakeholder Alignment**: Share a live, database-backed Project Brief summarizing approved scope, risks, milestones, and open questions.

---

## 4. Product Modules

| Module            | Route                                                     | Purpose                                                                                                                                                   |
| :---------------- | :-------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard**     | `/dashboard`                                              | Workspace overview: active projects, items needing review, open scope changes, and open tasks.                                                            |
| **Projects**      | `/projects`, `/projects/[projectId]`                      | Project directory and tabbed workspace (Overview, Meetings, Requirements, Decisions, Scope Changes, Deliverables, Action Items, Project Brief, Settings). |
| **Meetings**      | `/meetings`, `/projects/[projectId]/meetings/[meetingId]` | Manual meeting creation, transcript upload/parsing, and Gemini analysis triggers.                                                                         |
| **Requirements**  | `/requirements`                                           | Organization-wide requirements registry with search, filters, server pagination, verbatim quotes, and human review (`confirm`, `reject`, `unclear`).      |
| **Decisions**     | `/decisions`                                              | Decision log with Gemini extraction, manual entry, lifecycle transitions, and append-only `decision_history`.                                             |
| **Scope Changes** | `/scope-changes`                                          | Baseline locking, Gemini comparison, effort/timeline/cost/dependency impact assessment, and approval workflow.                                            |
| **Deliverables**  | `/deliverables`                                           | Deliverable tracking with requirement links, owners, due dates, and acceptance criteria progress.                                                         |
| **Action Items**  | `/action-items`                                           | Meeting-extracted or manual follow-up tasks with priority and overdue indicators.                                                                         |
| **Project Brief** | `/project-brief`                                          | Dynamic brief generated from live database records plus client clarification Q&A.                                                                         |
| **Settings**      | `/settings`, `/settings/profile`, `/settings/team`        | Workspace readiness, profile management, and organization member/invitation management.                                                                   |
