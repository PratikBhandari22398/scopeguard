'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { ModalDialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  MEETING_PLATFORM_LABELS,
  MEETING_SOURCE_TYPE_LABELS,
} from '@/lib/constants/statuses';
import {
  createMeetingBodySchema,
  type CreateMeetingBodySchema,
} from '@/lib/validations/meeting';
import type { Meeting } from '@/types';

interface CreateMeetingDialogProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  initialMeeting?: Meeting | null;
  onSaved: (meeting: Meeting) => void;
}

function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function CreateMeetingDialog({
  open,
  onClose,
  projectId,
  initialMeeting,
  onSaved,
}: CreateMeetingDialogProps) {
  const formKey = `${initialMeeting?.id ?? 'new'}-${open ? 'open' : 'closed'}`;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId="create-meeting-dialog-title"
      title={initialMeeting ? 'Edit Meeting Metadata' : 'Create Project Meeting'}
      description={
        initialMeeting
          ? 'Update the meeting schedule, participants, platform, or description.'
          : 'Stage a new meeting record for transcript paste or source file ingestion (.txt, .vtt, .srt, .pdf, .docx).'
      }
      className="max-w-2xl"
    >
      <CreateMeetingDialogForm
        key={formKey}
        onClose={onClose}
        projectId={projectId}
        initialMeeting={initialMeeting}
        onSaved={onSaved}
      />
    </ModalDialog>
  );
}

function CreateMeetingDialogForm({
  onClose,
  projectId,
  initialMeeting,
  onSaved,
}: Omit<CreateMeetingDialogProps, 'open'>) {
  const isEditing = Boolean(initialMeeting);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [participantsText, setParticipantsText] = React.useState(
    (initialMeeting?.participants ?? []).join(', '),
  );

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(createMeetingBodySchema),
    mode: 'onBlur',
    defaultValues: initialMeeting
      ? {
          title: initialMeeting.title,
          meetingDate: toDatetimeLocalValue(
            initialMeeting.meetingDate ?? initialMeeting.heldAt,
          ),
          duration:
            initialMeeting.duration !== null && initialMeeting.duration !== undefined
              ? String(initialMeeting.duration)
              : '',
          platform: (initialMeeting.platform ??
            'manual') as CreateMeetingBodySchema['platform'],
          sourceType: initialMeeting.sourceType,
          description: initialMeeting.description ?? '',
          participants: initialMeeting.participants ?? [],
          transcriptText: '',
        }
      : {
          title: '',
          meetingDate: '',
          duration: '',
          platform: 'manual' as const,
          sourceType: 'manual_transcript' as const,
          description: '',
          participants: [] as string[],
          transcriptText: '',
        },
  });

  React.useEffect(() => {
    if (!isEditing) {
      setValue('meetingDate', toDatetimeLocalValue(new Date().toISOString()), {
        shouldDirty: false,
      });
    }
  }, [isEditing, setValue]);

  const onSubmit = async (values: CreateMeetingBodySchema) => {
    setServerError(null);

    const parsedParticipants = participantsText
      .split(',')
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const normalizedDate = values.meetingDate
      ? new Date(values.meetingDate).toISOString()
      : null;

    try {
      const endpoint = isEditing
        ? `/api/meetings/${initialMeeting!.id}`
        : `/api/projects/${projectId}/meetings`;
      const method = isEditing ? 'PATCH' : 'POST';

      const payloadBody = isEditing
        ? {
            title: values.title,
            meetingDate: normalizedDate,
            duration: values.duration ?? null,
            platform: values.platform,
            sourceType: values.sourceType,
            description: values.description ?? null,
            participants: parsedParticipants,
          }
        : {
            title: values.title,
            meetingDate: normalizedDate,
            duration: values.duration ?? null,
            platform: values.platform,
            sourceType: values.sourceType,
            description: values.description ?? null,
            participants: parsedParticipants,
            transcriptText: values.transcriptText,
          };

      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadBody),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setServerError(
          payload?.error?.message ??
            (isEditing ? 'Unable to save meeting changes.' : 'Unable to create meeting.'),
        );
        return;
      }

      onSaved(payload.meeting);
      onClose();
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Network error while saving meeting.',
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError ? (
        <div
          role="alert"
          className="rounded-lg border border-terracotta/40 bg-terracotta/10 px-3 py-2.5 text-xs text-charcoal"
        >
          {serverError}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label htmlFor="meeting-title">Meeting title *</Label>
        <Input
          id="meeting-title"
          placeholder="e.g., Sprint 3 Stakeholder Scope Alignment"
          aria-invalid={Boolean(errors.title)}
          {...register('title')}
        />
        {errors.title ? (
          <p role="alert" className="text-xs text-terracotta">
            {errors.title.message}
          </p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="meeting-date">Date &amp; time</Label>
          <Input
            id="meeting-date"
            type="datetime-local"
            aria-invalid={Boolean(errors.meetingDate)}
            {...register('meetingDate')}
          />
          {errors.meetingDate ? (
            <p role="alert" className="text-xs text-terracotta">
              {errors.meetingDate.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="meeting-duration">Duration (minutes)</Label>
          <Input
            id="meeting-duration"
            type="number"
            min="1"
            max="1440"
            placeholder="e.g., 45"
            aria-invalid={Boolean(errors.duration)}
            {...register('duration')}
          />
          {errors.duration ? (
            <p role="alert" className="text-xs text-terracotta">
              {errors.duration.message}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="meeting-platform">Meeting platform</Label>
          <Select id="meeting-platform" {...register('platform')}>
            {Object.entries(MEETING_PLATFORM_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="meeting-source-type">Source type</Label>
          <Select id="meeting-source-type" {...register('sourceType')}>
            {(
              [
                'manual_transcript',
                'uploaded_transcript',
                'document',
                'audio_upload',
              ] as const
            ).map((key) => (
              <option key={key} value={key}>
                {MEETING_SOURCE_TYPE_LABELS[key]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="meeting-participants">Participants (comma-separated)</Label>
        <Input
          id="meeting-participants"
          value={participantsText}
          onChange={(e) => setParticipantsText(e.target.value)}
          placeholder="e.g., Maya Patel (Client PM), Pratik Bhandari (Lead), Alex Rivera"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="meeting-description">Meeting notes / agenda description</Label>
        <Textarea
          id="meeting-description"
          rows={2}
          placeholder="Context, agenda items, or goals covered in this session..."
          {...register('description')}
        />
      </div>

      {!isEditing ? (
        <div className="space-y-1.5">
          <Label htmlFor="meeting-initial-transcript">
            Initial pasted transcript (optional — or upload .txt / .vtt / .srt / .pdf /
            .docx after creating)
          </Label>
          <Textarea
            id="meeting-initial-transcript"
            rows={5}
            placeholder="Paste raw speaker turns or leave blank to upload a transcript/document file..."
            {...register('transcriptText')}
          />
        </div>
      ) : null}

      <div className="flex items-center justify-end gap-2 border-t border-beige pt-4">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              {isEditing ? 'Saving...' : 'Creating...'}
            </>
          ) : isEditing ? (
            'Save Changes'
          ) : (
            'Create Meeting'
          )}
        </Button>
      </div>
    </form>
  );
}
