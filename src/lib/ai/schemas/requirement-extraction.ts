import { z } from 'zod';
import {
  requirementCategorySchema,
  requirementExtractionStatusSchema,
} from '@/lib/validations/requirement';

export const geminiEvidenceQuoteSchema = z.object({
  quote: z.string().trim().min(3).max(1200),
  speaker: z.string().trim().max(120).nullable().default(null),
  timestampLabel: z.string().trim().max(60).nullable().default(null),
  segmentId: z.string().trim().max(60).nullable().optional().default(null),
  role: z.enum(['supporting', 'conflicting', 'context']).default('supporting'),
});

export const geminiExtractedRequirementSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(5).max(3000),
  category: requirementCategorySchema,
  extractionStatus: requirementExtractionStatusSchema,
  aiConfidence: z.number().min(0).max(1),
  contradictionSummary: z.string().trim().max(1000).nullable().optional().default(null),
  evidenceQuotes: z.array(geminiEvidenceQuoteSchema).max(12).default([]),
});

export const geminiExtractionResponseSchema = z.object({
  requirements: z.array(geminiExtractedRequirementSchema).max(100),
  warnings: z.array(z.string().trim().max(300)).max(25).default([]),
});

export type GeminiEvidenceQuote = z.infer<typeof geminiEvidenceQuoteSchema>;
export type GeminiExtractedRequirement = z.infer<typeof geminiExtractedRequirementSchema>;
export type GeminiExtractionResponse = z.infer<typeof geminiExtractionResponseSchema>;

/**
 * JSON Schema passed to Gemini Interactions API response_format so output
 * is structurally constrained before independent Zod verification.
 */
export const GEMINI_REQUIREMENT_EXTRACTION_JSON_SCHEMA: Record<string, unknown> = {
  type: 'object',
  required: ['requirements', 'warnings'],
  properties: {
    requirements: {
      type: 'array',
      items: {
        type: 'object',
        required: [
          'title',
          'description',
          'category',
          'extractionStatus',
          'aiConfidence',
          'contradictionSummary',
          'evidenceQuotes',
        ],
        properties: {
          title: { type: 'string' },
          description: { type: 'string' },
          category: {
            type: 'string',
            enum: [
              'functional',
              'non_functional',
              'feature',
              'pages_modules',
              'integrations',
              'ui_ux',
              'content',
              'technical_constraint',
              'deliverable',
              'deadline_milestone',
              'dependency',
              'budget_payment',
              'responsibility',
              'acceptance_criteria',
              'exclusion',
              'open_question',
            ],
          },
          extractionStatus: {
            type: 'string',
            enum: [
              'explicitly_approved',
              'requested',
              'proposed',
              'discussed',
              'unclear',
              'rejected',
              'contradictory',
            ],
          },
          aiConfidence: { type: 'number' },
          contradictionSummary: { type: ['string', 'null'] },
          evidenceQuotes: {
            type: 'array',
            items: {
              type: 'object',
              required: ['quote', 'speaker', 'timestampLabel', 'segmentId', 'role'],
              properties: {
                quote: { type: 'string' },
                speaker: { type: ['string', 'null'] },
                timestampLabel: { type: ['string', 'null'] },
                segmentId: { type: ['string', 'null'] },
                role: {
                  type: 'string',
                  enum: ['supporting', 'conflicting', 'context'],
                },
              },
            },
          },
        },
      },
    },
    warnings: {
      type: 'array',
      items: { type: 'string' },
    },
  },
};
