import { z } from 'zod';

export const meetingSourceTypeSchema = z.enum([
  'manual_transcript',
  'audio_upload',
  'google_meet_planned',
  'document',
]);

export const createMeetingSchema = z.object({
  projectId: z.string().uuid('projectId must be a valid UUID.'),
  title: z
    .string()
    .trim()
    .min(2, 'Meeting title must be at least 2 characters.')
    .max(160, 'Meeting title cannot exceed 160 characters.'),
  heldAt: z.string().datetime({ offset: true }).optional(),
  sourceType: meetingSourceTypeSchema.default('manual_transcript'),
  participants: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
  transcriptText: z.string().trim().max(250_000).optional(),
});

export const uploadMeetingTranscriptSchema = z.object({
  projectId: z.string().uuid('projectId must be a valid UUID.'),
  meetingTitle: z.string().trim().min(2).max(160),
  transcriptText: z
    .string()
    .trim()
    .min(20, 'Transcript must contain at least 20 characters.')
    .max(250_000, 'Transcript exceeds 250,000 characters.'),
  participants: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
});

export type CreateMeetingSchema = z.infer<typeof createMeetingSchema>;
export type UploadMeetingTranscriptSchema = z.infer<typeof uploadMeetingTranscriptSchema>;
