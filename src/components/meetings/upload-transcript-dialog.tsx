'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ModalDialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { DEMO_PROJECTS } from '@/lib/data/demo-data';
import { validateMeetingUploadFile } from '@/lib/security/upload';
import {
  uploadMeetingTranscriptSchema,
  type UploadMeetingTranscriptSchema,
} from '@/lib/validations/meeting';
import type { Meeting } from '@/types';

interface UploadTranscriptDialogProps {
  open: boolean;
  onClose: () => void;
  onUploadedPreview: (meeting: Meeting) => void;
}

export function UploadTranscriptDialog({
  open,
  onClose,
  onUploadedPreview,
}: UploadTranscriptDialogProps) {
  const [fileError, setFileError] = React.useState<string | null>(null);
  const [selectedFileName, setSelectedFileName] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(uploadMeetingTranscriptSchema),
    mode: 'onBlur',
    defaultValues: {
      projectId: DEMO_PROJECTS[0]?.id ?? '00000000-0000-4000-8000-000000000101',
      meetingTitle: '',
      transcriptText: '',
      participants: [] as string[],
    },
  });

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const file = event.target.files?.[0];
    if (!file) return;

    const validation = validateMeetingUploadFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });

    if (!validation.valid) {
      setFileError(validation.error ?? 'Unsupported file.');
      setSelectedFileName(null);
      return;
    }

    setSelectedFileName(file.name);
    if (validation.kind === 'transcript') {
      const content = await file.text();
      setValue('transcriptText', content.slice(0, 250_000), { shouldValidate: true });
    } else {
      setFileError(
        'Audio transcription via Whisper is planned for Phase 3 and is not connected yet. Please paste a text transcript for preview.',
      );
    }
  };

  const onSubmit = async (values: UploadMeetingTranscriptSchema) => {
    const now = new Date().toISOString();
    const previewMeeting: Meeting = {
      id: crypto.randomUUID(),
      projectId: values.projectId,
      sourceId: null,
      sourceType: 'manual_transcript',
      title: values.meetingTitle,
      heldAt: now,
      status: 'uploaded',
      transcriptStoragePath: selectedFileName ? `preview/${selectedFileName}` : null,
      transcriptPreview: values.transcriptText.slice(0, 220),
      summary:
        'Pending AI summarization & requirement extraction (OpenRouter pipeline connects in Phase 3).',
      participants: values.participants,
      createdAt: now,
      updatedAt: now,
      isDemoData: true,
    };

    onUploadedPreview(previewMeeting);
    reset();
    setSelectedFileName(null);
    onClose();
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      titleId="upload-transcript-title"
      title="Upload Meeting Transcript (Preview)"
      description="Validates transcript file rules and payload schema locally. No live AI call or Supabase Storage upload is performed in Phase 1."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="meeting-project">Project</Label>
          <Select id="meeting-project" {...register('projectId')}>
            {DEMO_PROJECTS.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="meeting-title">
            Meeting title <span aria-hidden="true">*</span>
          </Label>
          <Input
            id="meeting-title"
            placeholder="e.g., Client Sprint 3 Scope Review"
            aria-invalid={Boolean(errors.meetingTitle)}
            aria-describedby={errors.meetingTitle ? 'meeting-title-error' : undefined}
            {...register('meetingTitle')}
          />
          {errors.meetingTitle ? (
            <p id="meeting-title-error" role="alert" className="text-xs text-terracotta">
              {errors.meetingTitle.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="transcript-file">
            Optional transcript file (.txt, .md, .vtt, .srt)
          </Label>
          <Input
            id="transcript-file"
            type="file"
            accept=".txt,.md,.vtt,.srt,.json"
            onChange={handleFileChange}
            className="pt-2"
          />
          {fileError ? (
            <p role="alert" className="text-xs text-terracotta">
              {fileError}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="transcript-text">
            Transcript text <span aria-hidden="true">*</span>
          </Label>
          <Textarea
            id="transcript-text"
            rows={5}
            placeholder="Paste meeting transcript excerpts here (minimum 20 characters)..."
            aria-invalid={Boolean(errors.transcriptText)}
            aria-describedby={errors.transcriptText ? 'transcript-text-error' : undefined}
            {...register('transcriptText')}
          />
          {errors.transcriptText ? (
            <p
              id="transcript-text-error"
              role="alert"
              className="text-xs text-terracotta"
            >
              {errors.transcriptText.message}
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-beige pt-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            Stage Transcript Preview
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
