import { z } from 'zod';
import {
  evidenceAvailabilitySchema,
  requirementStatusSchema,
} from '@/lib/validations/requirement';
import {
  decisionStatusSchema,
  scopeChangeClassificationSchema,
} from '@/lib/validations/scope';

/**
 * Zod schemas validating structured outputs returned by AI providers.
 * All AI responses are treated as untrusted until they pass these schemas.
 */
export const aiMeetingSummaryOutputSchema = z.object({
  executiveSummary: z.string().min(10).max(4000),
  keyTopics: z.array(z.string().min(2).max(200)).max(25),
  openQuestionsCount: z.number().int().min(0),
});

export const aiExtractedRequirementItemSchema = z.object({
  proposedCode: z.string().min(2).max(32),
  title: z.string().min(3).max(200),
  description: z.string().min(5).max(3000),
  category: z.string().min(2).max(80),
  status: requirementStatusSchema,
  aiConfidence: z.number().min(0).max(1),
  evidenceAvailability: evidenceAvailabilitySchema,
  supportingQuotes: z.array(
    z.object({
      quote: z.string().min(3).max(1000),
      speaker: z.string().max(120).nullable(),
      timestampLabel: z.string().max(40).nullable(),
    }),
  ),
});

export const aiRequirementExtractionOutputSchema = z.object({
  requirements: z.array(aiExtractedRequirementItemSchema),
  warnings: z.array(z.string()).default([]),
});

export const aiDecisionClassificationOutputSchema = z.object({
  decisions: z.array(
    z.object({
      title: z.string().min(3).max(200),
      rationale: z.string().min(5).max(2000),
      decidedByLabel: z.string().max(120).nullable(),
      status: decisionStatusSchema,
    }),
  ),
});

export const aiContradictionOutputSchema = z.object({
  contradictions: z.array(
    z.object({
      subject: z.string().min(3).max(200),
      priorStatement: z.string().min(3).max(2000),
      newStatement: z.string().min(3).max(2000),
      severity: z.enum(['low', 'medium', 'high']),
      recommendedQuestion: z.string().min(5).max(500),
    }),
  ),
});

export const aiScopeComparisonOutputSchema = z.object({
  changes: z.array(
    z.object({
      title: z.string().min(3).max(200),
      classification: scopeChangeClassificationSchema,
      originalScopeText: z.string().nullable(),
      proposedScopeText: z.string().min(3).max(3000),
      impactSummary: z.string().min(3).max(1500),
      aiConfidence: z.number().min(0).max(1),
    }),
  ),
});

export const aiClarificationOutputSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string().min(5).max(800),
      context: z.string().min(5).max(1500),
      relatedRequirementCode: z.string().max(32).nullable(),
    }),
  ),
});

export const aiImpactEstimationOutputSchema = z.object({
  overallImpactLevel: z.enum(['minimal', 'moderate', 'significant', 'critical']),
  affectedAreas: z.array(z.string().min(2).max(150)),
  rationale: z.string().min(10).max(2000),
  suggestedReviewPath: z.enum(['internal_clarification', 'client_change_order']),
});

export type AIMeetingSummaryOutput = z.infer<typeof aiMeetingSummaryOutputSchema>;
export type AIRequirementExtractionOutput = z.infer<
  typeof aiRequirementExtractionOutputSchema
>;
export type AIDecisionClassificationOutput = z.infer<
  typeof aiDecisionClassificationOutputSchema
>;
export type AIContradictionOutput = z.infer<typeof aiContradictionOutputSchema>;
export type AIScopeComparisonOutput = z.infer<typeof aiScopeComparisonOutputSchema>;
export type AIClarificationOutput = z.infer<typeof aiClarificationOutputSchema>;
export type AIImpactEstimationOutput = z.infer<typeof aiImpactEstimationOutputSchema>;
