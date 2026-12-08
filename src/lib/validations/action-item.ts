import { z } from 'zod';

export const actionItemStatusSchema = z.enum([
  'open',
  'in_progress',
  'blocked',
  'completed',
]);

export const actionItemPrioritySchema = z.enum(['low', 'medium', 'high', 'critical']);

export const createActionItemSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Action item title must be at least 3 characters.')
    .max(200),
  description: z.string().trim().max(2500).nullable().optional(),
  priority: actionItemPrioritySchema.optional().default('medium'),
  assigneeName: z.string().trim().max(120).nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  status: actionItemStatusSchema.optional().default('open'),
  requirementId: z.string().uuid().nullable().optional(),
  meetingId: z.string().uuid().nullable().optional(),
  decisionId: z.string().uuid().nullable().optional(),
  sourceQuote: z.string().trim().max(2000).nullable().optional(),
  speaker: z.string().trim().max(120).nullable().optional(),
  timestampLabel: z.string().trim().max(60).nullable().optional(),
});

export const updateActionItemSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().max(2500).nullable().optional(),
  priority: actionItemPrioritySchema.optional(),
  assigneeName: z.string().trim().max(120).nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  status: actionItemStatusSchema.optional(),
  requirementId: z.string().uuid().nullable().optional(),
  decisionId: z.string().uuid().nullable().optional(),
});

export const actionItemListQuerySchema = z.object({
  projectId: z.string().uuid().optional(),
  status: actionItemStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
