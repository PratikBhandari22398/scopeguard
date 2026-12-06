import type { AICapability } from '../types';

export interface PromptTemplate {
  capability: AICapability;
  version: string;
  systemPrompt: string;
}

export const AI_PROMPT_TEMPLATES: Record<AICapability, PromptTemplate> = {
  meeting_summarization: {
    capability: 'meeting_summarization',
    version: '1.0.0',
    systemPrompt:
      'Summarize the meeting transcript strictly from observed statements. Output valid JSON matching the summary schema without inventing facts.',
  },
  requirement_extraction: {
    capability: 'requirement_extraction',
    version: '1.0.0',
    systemPrompt:
      'Extract explicit and implicit project requirements from the transcript. Keep AI confidence, evidence quotes, and ambiguity status separate. Output valid JSON.',
  },
  evidence_extraction: {
    capability: 'evidence_extraction',
    version: '1.0.0',
    systemPrompt:
      'Map verbatim transcript quotes, speakers, and timestamps to existing project requirements. Never fabricate quotes.',
  },
  decision_classification: {
    capability: 'decision_classification',
    version: '1.0.0',
    systemPrompt:
      'Identify explicit stakeholder decisions and flag whether any prior decision appears superseded or unresolved.',
  },
  contradiction_detection: {
    capability: 'contradiction_detection',
    version: '1.0.0',
    systemPrompt:
      'Compare new meeting statements against historical decisions and requirements to detect scope contradictions.',
  },
  scope_comparison: {
    capability: 'scope_comparison',
    version: '1.0.0',
    systemPrompt:
      'Compare candidate statements against the approved baseline scope version and classify items as added, modified, removed, clarification, contradiction, or pending.',
  },
  clarification_generation: {
    capability: 'clarification_generation',
    version: '1.0.0',
    systemPrompt:
      'Draft concise, client-ready clarification questions for ambiguous, missing, or contradictory scope items.',
  },
  impact_estimation: {
    capability: 'impact_estimation',
    version: '1.0.0',
    systemPrompt:
      'Estimate scope change impact across deliverables, dependencies, and approval workflow without inventing pricing commitments.',
  },
};
