import { z } from 'zod';

export const extractedDecisionItemSchema = z.object({
  title: z.string().trim().min(3).max(200),
  rationale: z.string().trim().min(5).max(2500),
  decidedByLabel: z.string().trim().max(120).nullable(),
  proposedLifecycleStatus: z.enum(['proposed', 'accepted', 'rejected', 'superseded']),
  evidenceQuote: z.string().trim().min(3).max(2000),
  speaker: z.string().trim().max(120).nullable(),
  timestampLabel: z.string().trim().max(60).nullable(),
  relatedRequirementCode: z.string().trim().max(40).nullable(),
  confidence: z.number().min(0).max(1),
});

export const geminiDecisionExtractionResponseSchema = z.object({
  decisions: z.array(extractedDecisionItemSchema).max(25),
});

export type ExtractedDecisionItem = z.infer<typeof extractedDecisionItemSchema>;
export type GeminiDecisionExtractionResponse = z.infer<
  typeof geminiDecisionExtractionResponseSchema
>;

export const GEMINI_DECISION_EXTRACTION_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['decisions'],
  properties: {
    decisions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'title',
          'rationale',
          'decidedByLabel',
          'proposedLifecycleStatus',
          'evidenceQuote',
          'speaker',
          'timestampLabel',
          'relatedRequirementCode',
          'confidence',
        ],
        properties: {
          title: { type: 'string' },
          rationale: { type: 'string' },
          decidedByLabel: { type: ['string', 'null'] },
          proposedLifecycleStatus: {
            type: 'string',
            enum: ['proposed', 'accepted', 'rejected', 'superseded'],
          },
          evidenceQuote: { type: 'string' },
          speaker: { type: ['string', 'null'] },
          timestampLabel: { type: ['string', 'null'] },
          relatedRequirementCode: { type: ['string', 'null'] },
          confidence: { type: 'number', minimum: 0, maximum: 1 },
        },
      },
    },
  },
} as const;
