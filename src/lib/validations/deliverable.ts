import { z } from 'zod';

export const deliverableStatusSchema = z.enum([
  'pending',
  'in_progress',
  'completed',
  'blocked',
]);

export const createDeliverableSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Deliverable title must be at least 3 characters.')
    .max(200),
  description: z.string().trim().max(3000).nullable().optional(),
  requirementId: z.string().uuid().nullable().optional(),
  ownerName: z.string().trim().max(120).nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  status: deliverableStatusSchema.optional().default('pending'),
  progressPercent: z.coerce.number().int().min(0).max(100).optional().default(0),
  acceptanceCriteria: z
    .array(z.string().trim().min(2).max(500))
    .max(20)
    .optional()
    .default([]),
});

export const updateDeliverableSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().max(3000).nullable().optional(),
  requirementId: z.string().uuid().nullable().optional(),
  ownerName: z.string().trim().max(120).nullable().optional(),
  dueDate: z.string().datetime().nullable().optional(),
  status: deliverableStatusSchema.optional(),
  progressPercent: z.coerce.number().int().min(0).max(100).optional(),
  approvalStatus: z.enum(['draft', 'pending_review', 'approved', 'rejected']).optional(),
  addCriterionStatement: z.string().trim().min(2).max(500).optional(),
  toggleCriterion: z
    .object({
      id: z.string().uuid(),
      isMet: z.boolean(),
    })
    .optional(),
});

export const deliverableListQuerySchema = z.object({
  projectId: z.string().uuid().optional(),
  status: deliverableStatusSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
