# AI Provider Architecture

ScopeGuard routes all AI tasks through a server-only provider abstraction (`src/lib/ai/`) with OpenRouter as the primary model gateway.

## Key Design Principles

1. **No Hardcoded Single Model**: `getAIConfiguration()` reads `OPENROUTER_MODEL` and per-capability routing profiles (`src/lib/ai/config.ts`).
2. **Untrusted Output Validation**: Every AI response is treated as untrusted until validated against strict Zod schemas (`src/lib/ai/schemas.ts`).
3. **Governance Separation**: AI confidence (`aiConfidence`), evidence availability (`evidenceAvailability`), human review (`humanReviewStatus`), and client approval (`clientApprovalStatus`) are never conflated.
4. **Safe Development Mock**: `MockAIProvider` (`isMock: true`) returns deterministic schema-valid payloads for unit testing without making paid API calls.

## Planned Capabilities

- `meeting_summarization`
- `requirement_extraction`
- `evidence_extraction`
- `decision_classification`
- `contradiction_detection`
- `scope_comparison`
- `clarification_generation`
- `impact_estimation`
