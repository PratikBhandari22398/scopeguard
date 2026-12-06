import { z } from 'zod';

export const extractRequirementsRequestSchema = z.object({
  projectId: z.string().uuid('projectId must be a valid UUID.'),
  meetingId: z.string().uuid('meetingId must be a valid UUID.'),
  transcriptText: z
    .string()
    .trim()
    .min(30, 'Transcript text must be at least 30 characters for extraction.')
    .max(250_000, 'Transcript text exceeds 250,000 characters.'),
  modelOverride: z.string().trim().min(1).max(120).optional(),
});

export const analyzeScopeRequestSchema = z.object({
  projectId: z.string().uuid('projectId must be a valid UUID.'),
  baselineScopeVersionId: z.string().uuid('baselineScopeVersionId must be a valid UUID.'),
  meetingId: z.string().uuid('meetingId must be a valid UUID.'),
  candidateSummary: z
    .string()
    .trim()
    .min(20, 'Candidate summary must be at least 20 characters.')
    .max(100_000),
});

export type ExtractRequirementsRequest = z.infer<typeof extractRequirementsRequestSchema>;
export type AnalyzeScopeRequest = z.infer<typeof analyzeScopeRequestSchema>;
