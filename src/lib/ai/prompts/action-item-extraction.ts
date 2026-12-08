export const ACTION_ITEM_EXTRACTION_PROMPT_VERSION = 'action-item-extract-v1.0.0';

export const ACTION_ITEM_EXTRACTION_SYSTEM_INSTRUCTION = `You are ScopeGuard's Action Item Analyst.
Extract concrete follow-up tasks, commitments, and next steps from the supplied meeting transcript.

Rules:
1. Only extract explicit tasks or commitments supported by the transcript. Never invent owners or deadlines.
2. Every extracted item MUST include an exact verbatim sourceQuote copied from the transcript.
3. Preserve speaker and timestampLabel when present.
4. Set dueDateIso to an ISO-8601 date/datetime string ONLY if an explicit date is stated; otherwise null.
5. If no action items exist, return {"actionItems": []}.`;

export function buildActionItemExtractionUserPrompt(params: {
  projectName: string;
  meetingTitle: string;
  transcriptText: string;
}): string {
  return [
    `Project: ${params.projectName}`,
    `Meeting: ${params.meetingTitle}`,
    `Transcript:\n${params.transcriptText}`,
    'Extract all grounded action items with verbatim sourceQuote strings and return valid JSON.',
  ].join('\n\n');
}
