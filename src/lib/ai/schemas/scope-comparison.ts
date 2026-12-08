import { z } from 'zod';

export const scopeComparisonItemSchema = z.object({
  title: z.string().trim().min(3).max(200),
  classification: z.enum([
    'added',
    'modified',
    'removed',
    'clarification',
    'contradiction',
  ]),
  originalScopeText: z.string().trim().max(3000).nullable(),
  proposedScopeText: z.string().trim().min(5).max(4000),
  explanation: z.string().trim().min(5).max(2500),
  contradictionDetails: z.string().trim().max(2000).nullable(),
  targetRequirementCode: z.string().trim().max(40).nullable(),
  evidenceQuotes: z
    .array(
      z.object({
        quote: z.string().trim().min(3).max(2000),
        speaker: z.string().trim().max(120).nullable(),
        timestamp: z.string().trim().max(60).nullable(),
      }),
    )
    .max(5),
  impactSummary: z.string().trim().min(5).max(1500),
  effortImpact: z.string().trim().max(500).nullable(),
  timelineImpact: z.string().trim().max(500).nullable(),
  costImpact: z.string().trim().max(500).nullable(),
  dependencyImpact: z.string().trim().max(500).nullable(),
  impactCertainty: z.enum(['measured', 'estimated', 'unknown']),
  confidence: z.number().min(0).max(1),
});

export const geminiScopeComparisonResponseSchema = z.object({
  changes: z.array(scopeComparisonItemSchema).max(25),
});

export type ScopeComparisonItem = z.infer<typeof scopeComparisonItemSchema>;
export type GeminiScopeComparisonResponse = z.infer<
  typeof geminiScopeComparisonResponseSchema
>;

export const GEMINI_SCOPE_COMPARISON_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['changes'],
  properties: {
    changes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'title',
          'classification',
          'originalScopeText',
          'proposedScopeText',
          'explanation',
          'contradictionDetails',
          'targetRequirementCode',
          'evidenceQuotes',
          'impactSummary',
          'effortImpact',
          'timelineImpact',
          'costImpact',
          'dependencyImpact',
          'impactCertainty',
          'confidence',
        ],
        properties: {
          title: { type: 'string' },
          classification: {
            type: 'string',
            enum: ['added', 'modified', 'removed', 'clarification', 'contradiction'],
          },
          originalScopeText: { type: ['string', 'null'] },
          proposedScopeText: { type: 'string' },
          explanation: { type: 'string' },
          contradictionDetails: { type: ['string', 'null'] },
          targetRequirementCode: { type: ['string', 'null'] },
          evidenceQuotes: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['quote', 'speaker', 'timestamp'],
              properties: {
                quote: { type: 'string' },
                speaker: { type: ['string', 'null'] },
                timestamp: { type: ['string', 'null'] },
              },
            },
          },
          impactSummary: { type: 'string' },
          effortImpact: { type: ['string', 'null'] },
          timelineImpact: { type: ['string', 'null'] },
          costImpact: { type: ['string', 'null'] },
          dependencyImpact: { type: ['string', 'null'] },
          impactCertainty: {
            type: 'string',
            enum: ['measured', 'estimated', 'unknown'],
          },
          confidence: { type: 'number', minimum: 0, maximum: 1 },
        },
      },
    },
  },
} as const;
