import { z } from 'zod';

export const decisionLifecycleStatusSchema = z.enum([
  'proposed',
  'accepted',
  'rejected',
  'superseded',
]);

export const createDecisionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Decision title must be at least 3 characters.')
    .max(200),
  rationale: z
    .string()
    .trim()
    .min(5, 'Decision rationale must be at least 5 characters.')
    .max(3000),
  meetingId: z.string().uuid().nullable().optional(),
  requirementId: z.string().uuid().nullable().optional(),
  decidedByLabel: z.string().trim().max(120).nullable().optional(),
  decidedAt: z.string().datetime().optional(),
  lifecycleStatus: decisionLifecycleStatusSchema.optional().default('proposed'),
  evidenceQuote: z.string().trim().max(2000).nullable().optional(),
  speaker: z.string().trim().max(120).nullable().optional(),
  timestampLabel: z.string().trim().max(60).nullable().optional(),
  supersedesDecisionId: z.string().uuid().nullable().optional(),
});

export const updateDecisionSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  rationale: z.string().trim().min(5).max(3000).optional(),
  lifecycleStatus: decisionLifecycleStatusSchema.optional(),
  decidedByLabel: z.string().trim().max(120).nullable().optional(),
  requirementId: z.string().uuid().nullable().optional(),
  meetingId: z.string().uuid().nullable().optional(),
  evidenceQuote: z.string().trim().max(2000).nullable().optional(),
  speaker: z.string().trim().max(120).nullable().optional(),
  timestampLabel: z.string().trim().max(60).nullable().optional(),
  supersedesDecisionId: z.string().uuid().nullable().optional(),
  reviewNotes: z.string().trim().max(2000).nullable().optional(),
});

export const extractDecisionsSchema = z.object({
  meetingId: z.string().uuid().nullable().optional(),
  includeRequirements: z.boolean().optional().default(true),
});

export const decisionListQuerySchema = z.object({
  projectId: z.string().uuid().optional(),
  lifecycleStatus: decisionLifecycleStatusSchema.optional(),
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
