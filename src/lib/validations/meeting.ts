import { z } from 'zod';

export const meetingSourceTypeSchema = z.enum([
  'manual_transcript',
  'uploaded_transcript',
  'audio_upload',
  'google_meet_planned',
  'document',
]);

export const meetingStatusSchema = z.enum([
  'pending',
  'planned',
  'uploaded',
  'transcribing',
  'processing',
  'completed',
  'failed',
]);

export const meetingPlatformSchema = z.enum([
  'manual',
  'google_meet',
  'zoom',
  'microsoft_teams',
  'in_person',
  'phone',
  'other',
]);

const optionalMeetingDateSchema = z.preprocess(
  (value) => (value === '' ? null : value),
  z
    .string()
    .trim()
    .refine(
      (val) => !Number.isNaN(Date.parse(val)),
      'Meeting date must be a valid date/time.',
    )
    .nullable()
    .optional(),
);

const optionalDurationSchema = z.preprocess(
  (value) => (value === '' || value === null || value === undefined ? null : value),
  z.coerce
    .number()
    .int('Duration must be a whole number of minutes.')
    .min(1, 'Duration must be at least 1 minute.')
    .max(1440, 'Duration cannot exceed 1440 minutes (24 hours).')
    .nullable()
    .optional(),
);

const optionalTextSchema = (max: number) =>
  z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
    z.string().trim().max(max).nullable().optional(),
  );

export const participantsInputSchema = z
  .array(z.string().trim().min(1).max(120))
  .max(100)
  .default([]);

export const meetingIdParamSchema = z.object({
  meetingId: z.string().uuid('meetingId must be a valid UUID.'),
});

export const projectMeetingParamsSchema = z.object({
  projectId: z.string().uuid('projectId must be a valid UUID.'),
});

export const createMeetingBodySchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Meeting title must be at least 2 characters.')
    .max(180, 'Meeting title cannot exceed 180 characters.'),
  meetingDate: optionalMeetingDateSchema,
  heldAt: optionalMeetingDateSchema,
  duration: optionalDurationSchema,
  platform: meetingPlatformSchema.default('manual'),
  description: optionalTextSchema(4000),
  sourceType: meetingSourceTypeSchema.default('manual_transcript'),
  participants: participantsInputSchema,
  transcriptText: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.string().trim().max(250_000).optional(),
  ),
});

export const createMeetingSchema = createMeetingBodySchema.extend({
  projectId: z.string().uuid('projectId must be a valid UUID.'),
});

export const updateMeetingSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Meeting title must be at least 2 characters.')
      .max(180, 'Meeting title cannot exceed 180 characters.')
      .optional(),
    meetingDate: optionalMeetingDateSchema,
    duration: optionalDurationSchema,
    platform: meetingPlatformSchema.optional(),
    description: optionalTextSchema(4000),
    participants: z.array(z.string().trim().min(1).max(120)).max(100).optional(),
    sourceType: meetingSourceTypeSchema.optional(),
  })
  .refine((data) => Object.values(data).some((v) => v !== undefined), {
    message: 'Provide at least one meeting field to update.',
  });

export const meetingListQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  processingStatus: z.union([meetingStatusSchema, z.literal('all')]).default('all'),
  dateFrom: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid start date filter.')
    .optional(),
  dateTo: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid end date filter.')
    .optional(),
  sort: z.enum(['newest', 'oldest']).default('newest'),
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export const ingestMeetingTranscriptSchema = z.preprocess(
  (val) =>
    val && typeof val === 'object' && !('action' in val)
      ? { ...(val as Record<string, unknown>), action: 'paste' }
      : val,
  z.discriminatedUnion('action', [
    z.object({
      action: z.literal('paste'),
      transcriptText: z
        .string()
        .trim()
        .min(20, 'Transcript must contain at least 20 characters.')
        .max(250_000, 'Transcript exceeds 250,000 characters.'),
      sourceLabel: z.string().trim().max(180).optional(),
    }),
    z.object({
      action: z.literal('retry'),
      sourceId: z.string().uuid('sourceId must be a valid UUID.').optional(),
    }),
  ]),
);

export const uploadMeetingTranscriptSchema = z.object({
  projectId: z.string().uuid('projectId must be a valid UUID.'),
  meetingTitle: z.string().trim().min(2).max(180),
  transcriptText: z
    .string()
    .trim()
    .min(20, 'Transcript must contain at least 20 characters.')
    .max(250_000, 'Transcript exceeds 250,000 characters.'),
  participants: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
});

export type CreateMeetingBodySchema = z.infer<typeof createMeetingBodySchema>;
export type CreateMeetingSchema = z.infer<typeof createMeetingSchema>;
export type UpdateMeetingSchema = z.infer<typeof updateMeetingSchema>;
export type MeetingListQuerySchema = z.infer<typeof meetingListQuerySchema>;
export type UploadMeetingTranscriptSchema = z.infer<typeof uploadMeetingTranscriptSchema>;
