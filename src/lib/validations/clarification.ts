import { z } from 'zod';

export const clarificationStatusSchema = z.enum([
  'open',
  'sent_to_client',
  'answered',
  'resolved',
]);

export const createClarificationSchema = z.object({
  question: z.string().trim().min(5, 'Clarification question is too short.').max(2000),
  context: z.string().trim().max(2000).nullable().optional(),
  requirementId: z.string().uuid().nullable().optional(),
  meetingId: z.string().uuid().nullable().optional(),
});

export const updateClarificationSchema = z.object({
  id: z.string().uuid(),
  answer: z.string().trim().max(4000).nullable().optional(),
  status: clarificationStatusSchema.optional(),
});
