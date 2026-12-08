import { z } from 'zod';

export const extractedActionItemSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(2000).nullable(),
  assigneeName: z.string().trim().max(120).nullable(),
  dueDateIso: z.string().trim().max(40).nullable(),
  priority: z.enum(['low', 'medium', 'high', 'critical']),
  sourceQuote: z.string().trim().min(3).max(2000),
  speaker: z.string().trim().max(120).nullable(),
  timestampLabel: z.string().trim().max(60).nullable(),
});

export const geminiActionItemExtractionResponseSchema = z.object({
  actionItems: z.array(extractedActionItemSchema).max(30),
});

export type GeminiActionItemExtractionResponse = z.infer<
  typeof geminiActionItemExtractionResponseSchema
>;

export const GEMINI_ACTION_ITEM_EXTRACTION_JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['actionItems'],
  properties: {
    actionItems: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'title',
          'description',
          'assigneeName',
          'dueDateIso',
          'priority',
          'sourceQuote',
          'speaker',
          'timestampLabel',
        ],
        properties: {
          title: { type: 'string' },
          description: { type: ['string', 'null'] },
          assigneeName: { type: ['string', 'null'] },
          dueDateIso: { type: ['string', 'null'] },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
          sourceQuote: { type: 'string' },
          speaker: { type: ['string', 'null'] },
          timestampLabel: { type: ['string', 'null'] },
        },
      },
    },
  },
} as const;
