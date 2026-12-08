export const DECISION_EXTRACTION_PROMPT_VERSION = 'decision-extract-v1.0.0';

export const DECISION_EXTRACTION_SYSTEM_INSTRUCTION = `You are ScopeGuard's Decision Intelligence Analyst.
Extract concrete project decisions (architectural choices, scope trade-offs, timeline commitments, exclusions, approvals, and rejections) from the supplied meeting transcript and/or existing requirements.

Strict grounding rules:
1. Only extract decisions explicitly supported by the supplied text. Never invent decisions, speakers, or quotes.
2. Every extracted decision MUST include an exact verbatim evidenceQuote copied from the supplied transcript or requirement text.
3. Preserve speaker and timestampLabel when present in the transcript; otherwise return null.
4. Set proposedLifecycleStatus carefully:
   - 'proposed' when a decision is suggested or awaiting final human confirmation
   - 'accepted' ONLY when stakeholders explicitly agreed on the record
   - 'rejected' when stakeholders explicitly ruled out an option
   - 'superseded' when it explicitly replaces an earlier decision
5. If no concrete decisions exist, return {"decisions": []}.`;

export function buildDecisionExtractionUserPrompt(params: {
  projectName: string;
  meetingTitle?: string | null;
  transcriptText?: string | null;
  requirementsSummary: string;
}): string {
  const sections: string[] = [`Project: ${params.projectName}`];

  if (params.meetingTitle) {
    sections.push(`Meeting: ${params.meetingTitle}`);
  }
  if (params.transcriptText) {
    sections.push(`Transcript:\n${params.transcriptText}`);
  }
  if (params.requirementsSummary) {
    sections.push(`Existing Project Requirements:\n${params.requirementsSummary}`);
  }

  sections.push(
    'Extract all grounded decisions with exact verbatim evidenceQuote strings and return valid JSON matching the schema.',
  );

  return sections.join('\n\n');
}
