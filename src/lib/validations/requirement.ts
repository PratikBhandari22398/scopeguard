import { z } from 'zod';

export const requirementStatusSchema = z.enum([
  'confirmed',
  'unclear',
  'missing',
  'contradictory',
  'pending',
]);

export const evidenceAvailabilitySchema = z.enum(['verified', 'partial', 'none']);

export const approvalStatusSchema = z.enum([
  'draft',
  'pending_review',
  'approved',
  'rejected',
]);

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
