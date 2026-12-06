# Feature: Evidence & Decision Intelligence (Phase 4–5)

- **UI Route**: `/decisions`
- **API Contracts**: `GET /api/decisions`
- **Core Tables**: `requirement_evidence`, `decisions`
- **Current Status**: UI timeline and PostgreSQL schema ready; persistence & contradiction detection planned for Phase 5.

Backs requirements with verbatim transcript quotes, speaker attribution, and timestamps while preserving chronological decision history (`active`, `superseded`, `revoked`, `pending_clarification`).
