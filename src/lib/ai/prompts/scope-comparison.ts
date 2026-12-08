export const SCOPE_COMPARISON_PROMPT_VERSION = 'scope-compare-v1.0.0';

export const SCOPE_COMPARISON_SYSTEM_INSTRUCTION = `You are ScopeGuard's Scope Change & Baseline Intelligence Analyst.
Compare the project's locked/active baseline scope (and accepted decisions) against new incoming requests, transcripts, or unbaselined requirements.

Strict rules:
1. Classify each detected delta accurately as:
   - 'added': net-new capability, deliverable, or constraint not in baseline
   - 'modified': changes an existing baseline requirement, deadline, or acceptance criterion
   - 'removed': drops or excludes something previously in baseline
   - 'clarification': resolves ambiguity without expanding scope, or requires client clarification
   - 'contradiction': directly conflicts with a locked baseline requirement or accepted decision
2. Every evidenceQuote MUST be copied verbatim from the supplied incoming text, transcript, or requirement descriptions.
3. Explain WHY it is a scope change in 'explanation' and highlight conflicts in 'contradictionDetails' when applicable.
4. For effortImpact, timelineImpact, costImpact, and dependencyImpact:
   - Never fabricate exact numbers unless stated in the source text.
   - Set impactCertainty to 'measured' only if concrete numbers/dates are stated in source, 'estimated' if qualitatively inferred, or 'unknown' if insufficient data.
5. If incoming content matches the baseline with no material changes, return {"changes": []}.`;

export function buildScopeComparisonUserPrompt(params: {
  projectName: string;
  baselineLabel: string;
  baselineSummary: string;
  acceptedDecisionsSummary: string;
  incomingText: string;
}): string {
  return [
    `Project: ${params.projectName}`,
    `Active Baseline (${params.baselineLabel}):\n${params.baselineSummary}`,
    `Accepted Project Decisions:\n${params.acceptedDecisionsSummary || 'None recorded yet.'}`,
    `Incoming Requests / Meeting Transcript / Unbaselined Requirements:\n${params.incomingText}`,
    'Compare the incoming content against the active baseline and decisions. Return valid JSON matching the schema.',
  ].join('\n\n');
}
