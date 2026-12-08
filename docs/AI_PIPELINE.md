# ScopeGuard — AI Pipeline & Verification Architecture

ScopeGuard uses `@google/genai` (`GEMINI_MODEL=gemini-3.5-flash-lite` or configured model) strictly on the server with structured JSON schemas and Zod validation.

---

## 1. Meeting Ingestion Flow

```mermaid
flowchart TD
  Input["Manual Transcript or File Upload (.txt, .md, .vtt, .srt, .docx, .json)"] --> Validate["Validate MIME Type, Size & Project Membership"]
  Validate --> StoreFile["Upload Source File to Supabase Storage (meeting-sources)"]
  StoreFile --> Parse["Parse & Normalize Speaker Turns and Timestamps"]
  Parse --> SaveDB["Save Normalized Transcript & Hash in public.meetings"]
  SaveDB --> Ready["Meeting Ready for Analysis"]
```

---

## 2. Gemini AI Requirement Extraction Flow

```mermaid
flowchart TD
  Trigger["POST /api/meetings/[meetingId]/analyze"] --> HashCheck{"Existing Completed Run for Transcript Hash?"}
  HashCheck -- Yes & Not Forced --> Reuse["Reuse Idempotent Extraction Results"]
  HashCheck -- No or Force Rerun --> Chunk["Chunk Transcript (transcript-chunker)"]
  Chunk --> Gemini["GeminiRequirementProvider (Structured JSON Schema)"]
  Gemini --> ZodCheck["Zod Schema Validation"]
  ZodCheck --> Grounding["Verify Evidence Quotes & Dedup / Contradiction Check"]
  Grounding --> Persist["Persist requirements, requirement_evidence & ai_extraction_runs"]
```

---

## 3. Evidence Verification Flow

```mermaid
flowchart TD
  AIQuote["AI-Proposed Evidence Quote"] --> ExactMatch{"Exact Substring in Source Transcript?"}
  ExactMatch -- Yes --> Verified["Mark Verified (verbatim match)"]
  ExactMatch -- No --> NormMatch{"Normalized Whitespace Match?"}
  NormMatch -- Yes --> Partial["Mark Partial Match & Preserve Context"]
  NormMatch -- No --> RejectQuote["Reject Fabricated Quote / Flag Missing Evidence"]
```

---

## 4. Human Review & Stakeholder Approval Flow

```mermaid
flowchart TD
  Extracted["AI Extracted Requirement (human_review_status: pending_review, client_approval_status: pending_review)"] --> HumanReview["Human Reviewer Action"]
  HumanReview --> Confirm["Confirm -> human_review_status = approved"]
  HumanReview --> Reject["Reject -> human_review_status = rejected"]
  HumanReview --> Unclear["Mark Unclear -> status = unclear"]
  Confirm --> BaselineLock["Admin Locks Scope Baseline / Approves Scope Change"]
  BaselineLock --> ClientApproved["DB Trigger Permits client_approval_status = approved"]
```

- **Key Principle**: `ai_confidence` and `human_review_status` **never** grant `client_approval_status = 'approved'`. Database trigger `trg_requirements_protect_client_approval` enforces that `client_approval_status` can only change inside `lock_scope_version_with_approval` or `review_scope_change_tx`.

---

## 5. Deduplication & Contradiction Detection

- **Deduplication**: Normalized `dedupe_key` (`idx_requirements_project_dedupe_unique`) and `23505` retry/merge logic prevent duplicate `REQ-NNN` records when re-running extraction.
- **Cross-Meeting Contradictions**: If a newly extracted `'proposed'` requirement conflicts with a previously `'rejected'` requirement on the same `dedupe_key` (or vice versa), it is surfaced as `contradictory` rather than silently overwritten.
