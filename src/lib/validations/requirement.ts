import { z } from 'zod';

export const requirementStatusSchema = z.enum([
  'confirmed',
  'unclear',
  'missing',
  'contradictory',
  'pending',
]);

export const requirementExtractionStatusSchema = z.enum([
  'explicitly_approved',
  'requested',
  'proposed',
  'discussed',
  'unclear',
  'rejected',
  'contradictory',
]);

export const requirementCategorySchema = z.enum([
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
]);

export const evidenceAvailabilitySchema = z.enum(['verified', 'partial', 'none']);

export const approvalStatusSchema = z.enum([
  'draft',
  'pending_review',
  'approved',
  'rejected',
]);

export const requirementIdParamSchema = z.object({
  requirementId: z.string().uuid('requirementId must be a valid UUID.'),
});

export const analyzeMeetingBodySchema = z.object({
  forceRerun: z.boolean().optional().default(false),
});

export const requirementListQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).default('all'),
  reviewStatus: z.union([approvalStatusSchema, z.literal('all')]).default('all'),
  extractionStatus: z
    .union([requirementExtractionStatusSchema, z.literal('all')])
    .default('all'),
  meetingId: z.string().uuid('meetingId must be a valid UUID.').optional(),
  sortBy: z
    .enum(['newest', 'confidence_desc', 'code_asc', 'review_status'])
    .default('newest'),
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});

export const updateRequirementSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, 'Requirement title must be at least 3 characters.')
      .max(200, 'Requirement title cannot exceed 200 characters.')
      .optional(),
    description: z
      .string()
      .trim()
      .min(5, 'Requirement description must be at least 5 characters.')
      .max(4000, 'Requirement description cannot exceed 4000 characters.')
      .optional(),
    category: requirementCategorySchema.optional(),
    reviewNotes: z.preprocess(
      (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
      z.string().trim().max(2000).nullable().optional(),
    ),
  })
  .refine((v) => Object.values(v).some((item) => item !== undefined), {
    message: 'Provide at least one requirement field to update.',
  });

export const reviewRequirementSchema = z.object({
  action: z.enum(['confirm', 'reject', 'mark_unclear', 'reset_pending']),
  reviewNotes: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
    z.string().trim().max(2000).nullable().optional(),
  ),
  editedDescription: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.string().trim().min(5).max(4000).optional(),
  ),
});

export const requirementEvidenceSchema = z.object({
  id: z.string().uuid(),
  requirementId: z.string().uuid(),
  meetingId: z.string().uuid().nullable(),
  quote: z.string().min(1),
  speaker: z.string().nullable(),
  timestampLabel: z.string().nullable(),
  sourceReference: z.string().nullable(),
  createdAt: z.string(),
});

export const requirementSchema = z.object({
  id: z.string().uuid(),
  projectId: z.string().uuid(),
  sourceMeetingId: z.string().uuid().nullable(),
  code: z.string().min(2).max(32),
  title: z.string().min(2).max(200),
  description: z.string().min(1).max(4000),
  category: z.string().min(1).max(80),
  status: requirementStatusSchema,
  aiConfidence: z.number().min(0).max(1).nullable(),
  evidenceAvailability: evidenceAvailabilitySchema,
  humanReviewStatus: approvalStatusSchema,
  clientApprovalStatus: approvalStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type AnalyzeMeetingBody = z.infer<typeof analyzeMeetingBodySchema>;
export type RequirementListQueryInput = z.infer<typeof requirementListQuerySchema>;
export type UpdateRequirementBody = z.infer<typeof updateRequirementSchema>;
export type ReviewRequirementBody = z.infer<typeof reviewRequirementSchema>;
