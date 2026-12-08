import { z } from 'zod';
import { approvalStatusSchema } from './requirement';

export const scopeChangeClassificationSchema = z.enum([
  'added',
  'modified',
  'removed',
  'clarification',
  'contradiction',
  'pending',
]);

export const decisionStatusSchema = z.enum([
  'active',
  'superseded',
  'revoked',
  'pending_clarification',
]);

export const scopeChangeSchema = z.object({
  id: z.string().uuid(),
  projectId: z.string().uuid(),
  baseVersionId: z.string().uuid().nullable(),
  sourceMeetingId: z.string().uuid().nullable(),
  targetRequirementId: z.string().uuid().nullable(),
  title: z.string().min(2).max(200),
  originalScopeText: z.string().nullable(),
  proposedScopeText: z.string().min(1),
  classification: scopeChangeClassificationSchema,
  impactSummary: z.string().nullable(),
  aiConfidence: z.number().min(0).max(1).nullable(),
  reviewStatus: approvalStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const scopeApprovalInputSchema = z.object({
  projectId: z.string().uuid(),
  scopeVersionId: z.string().uuid().nullable().optional(),
  scopeChangeId: z.string().uuid().nullable().optional(),
  status: approvalStatusSchema,
  decisionNotes: z.string().trim().max(2000).optional(),
});

export const createScopeBaselineSchema = z.object({
  label: z.string().trim().min(2, 'Baseline label is required.').max(120),
  approvalNotes: z.string().trim().max(2000).nullable().optional(),
});

export const analyzeScopeSchema = z.object({
  projectId: z.string().uuid('Valid projectId is required.'),
  meetingId: z.string().uuid().nullable().optional(),
  proposedRequestText: z.string().trim().max(12000).nullable().optional(),
});

export const reviewScopeChangeSchema = z.object({
  reviewStatus: z.enum(['approved', 'rejected', 'pending_review']),
  reviewNotes: z.string().trim().max(2000).nullable().optional(),
});

export const scopeChangeListQuerySchema = z.object({
  projectId: z.string().uuid().optional(),
  reviewStatus: approvalStatusSchema.optional(),
  classification: scopeChangeClassificationSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
});
