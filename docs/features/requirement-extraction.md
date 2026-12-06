# Feature: Requirement Extraction (Phase 4)

- **UI Route**: `/requirements`
- **API Contracts**: `GET /api/requirements`, `POST /api/ai/extract-requirements`
- **Statuses**: `confirmed`, `unclear`, `missing`, `contradictory`, `pending`
- **Current Status**: UI, Zod schemas, and `ScopeGuardAIService.extractRequirements` scaffolded.

Explicitly separates `aiConfidence`, `evidenceAvailability`, `humanReviewStatus`, and `clientApprovalStatus`.
