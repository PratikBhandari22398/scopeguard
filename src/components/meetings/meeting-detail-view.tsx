'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  FileAudio,
  FileUp,
  Loader2,
  RefreshCw,
  Trash2,
  Type,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CreateMeetingDialog } from '@/components/meetings/create-meeting-dialog';
import { MeetingAnalysisPanel } from '@/components/meetings/meeting-analysis-panel';
import { MeetingIntelligenceDashboard } from '@/components/meetings/meeting-intelligence-dashboard';
import { TranscriptViewer } from '@/components/meetings/transcript-viewer';
import {
  MEETING_PLATFORM_LABELS,
  MEETING_SOURCE_TYPE_LABELS,
  MEETING_STATUS_META,
} from '@/lib/constants/statuses';
import { validateMeetingUploadFile } from '@/lib/security/upload';
import { formatDateTimeShort, formatFileSize } from '@/lib/utils/format';
import type { Meeting } from '@/types';

interface MeetingDetailViewProps {
  initialMeeting: Meeting;
  projectName: string;
  canWrite: boolean;
  canDelete: boolean;
}

export function MeetingDetailView({
  initialMeeting,
  projectName,
  canWrite,
  canDelete,
}: MeetingDetailViewProps) {
  const router = useRouter();
  const [meeting, setMeeting] = React.useState<Meeting>(initialMeeting);
  const [ingestionMode, setIngestionMode] = React.useState<'upload' | 'paste'>('upload');
  const [pasteText, setPasteText] = React.useState(initialMeeting.transcriptText ?? '');
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [uploadPercent, setUploadPercent] = React.useState<number>(0);
  const [uploadStage, setUploadStage] = React.useState<string | null>(null);
  const [busyAction, setBusyAction] = React.useState<
    'paste' | 'upload' | 'retry' | 'delete' | null
  >(null);
  const [feedbackError, setFeedbackError] = React.useState<string | null>(null);
  const [feedbackNotice, setFeedbackNotice] = React.useState<string | null>(null);
  const [editOpen, setEditOpen] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const effectiveStatus = meeting.processingStatus ?? meeting.status;
  const statusMeta = MEETING_STATUS_META[effectiveStatus] ?? MEETING_STATUS_META.pending;

  const handlePasteSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedbackError(null);
    setFeedbackNotice(null);

    if (pasteText.trim().length < 20) {
      setFeedbackError('Paste at least 20 characters of meeting transcript text.');
      return;
    }

    setBusyAction('paste');
    try {
      const response = await fetch(`/api/meetings/${meeting.id}/transcript`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'paste',
          transcriptText: pasteText,
        }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (payload?.meeting) setMeeting(payload.meeting);
        setFeedbackError(payload?.error?.message ?? 'Unable to save transcript.');
        return;
      }

      setMeeting(payload.meeting);
      setPasteText(payload.meeting.transcriptText ?? pasteText);
      setFeedbackNotice(
        'Transcript normalized and saved cleanly. Speakers, timestamps, and paragraphs preserved.',
      );
      router.refresh();
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Network error while saving transcript.',
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleFileSelected = (event: React.ChangeEvent<HTMLInputElement>) => {
    setFeedbackError(null);
    setFeedbackNotice(null);
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const validation = validateMeetingUploadFile({
      name: file.name,
      size: file.size,
      type: file.type,
    });
    if (!validation.valid) {
      setSelectedFile(null);
      setFeedbackError(validation.error ?? 'Unsupported file selection.');
      return;
    }

    setSelectedFile(file);
  };

  const handleUploadSubmit = async () => {
    if (!selectedFile) return;
    setFeedbackError(null);
    setFeedbackNotice(null);
    setBusyAction('upload');
    setUploadPercent(10);
    setUploadStage('Uploading file to private project storage...');

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const responsePayload = await new Promise<{
        status: number;
        body: Record<string, unknown>;
      }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `/api/meetings/${meeting.id}/sources`);

        xhr.upload.onprogress = (progressEvent) => {
          if (progressEvent.lengthComputable) {
            const pct = Math.min(
              75,
              Math.round((progressEvent.loaded / progressEvent.total) * 70) + 5,
            );
            setUploadPercent(pct);
          }
        };

        xhr.upload.onload = () => {
          setUploadPercent(82);
          setUploadStage('Extracting & normalizing transcript on server...');
        };

        xhr.onload = () => {
          setUploadPercent(100);
          try {
            const parsed = JSON.parse(xhr.responseText || '{}');
            resolve({ status: xhr.status, body: parsed });
          } catch {
            resolve({ status: xhr.status, body: {} });
          }
        };

        xhr.onerror = () => {
          reject(new Error('Network upload error occurred.'));
        };

        xhr.send(formData);
      });

      if (responsePayload.status < 200 || responsePayload.status >= 300) {
        if (responsePayload.body.meeting) {
          setMeeting(responsePayload.body.meeting as Meeting);
        }
        const errObj = responsePayload.body.error as { message?: string } | undefined;
        setFeedbackError(errObj?.message ?? 'Source upload or text extraction failed.');
        return;
      }

      const updatedMeeting = responsePayload.body.meeting as Meeting | undefined;
      if (updatedMeeting) {
        setMeeting(updatedMeeting);
        if (updatedMeeting.transcriptText) {
          setPasteText(updatedMeeting.transcriptText);
        }
      }

      setSelectedFile(null);
      if (
        updatedMeeting?.sourceType === 'audio_upload' &&
        (updatedMeeting.processingStatus ?? updatedMeeting.status) === 'pending'
      ) {
        setFeedbackNotice(
          'Audio source saved privately in meeting-sources. Automatic Whisper transcription connects in a future step.',
        );
      } else {
        setFeedbackNotice(
          'Original file archived safely and normalized transcript is ready below.',
        );
      }
      router.refresh();
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setBusyAction(null);
      setUploadStage(null);
    }
  };

  const handleRetryProcessing = async () => {
    setFeedbackError(null);
    setFeedbackNotice(null);
    setBusyAction('retry');
    try {
      const response = await fetch(`/api/meetings/${meeting.id}/transcript`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'retry' }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (payload?.meeting) setMeeting(payload.meeting);
        setFeedbackError(payload?.error?.message ?? 'Retry failed.');
        return;
      }
      setMeeting(payload.meeting);
      if (payload.meeting?.transcriptText) {
        setPasteText(payload.meeting.transcriptText);
      }
      setFeedbackNotice('Re-extraction succeeded and transcript is now completed.');
      router.refresh();
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Network error during retry.',
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteMeeting = async () => {
    setBusyAction('delete');
    setFeedbackError(null);
    try {
      const response = await fetch(`/api/meetings/${meeting.id}`, {
        method: 'DELETE',
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFeedbackError(payload?.error?.message ?? 'Unable to delete meeting.');
        return;
      }
      router.push(`/projects/${meeting.projectId}?tab=meetings`);
      router.refresh();
    } catch (err) {
      setFeedbackError(
        err instanceof Error ? err.message : 'Network error while deleting meeting.',
      );
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/projects/${meeting.projectId}?tab=meetings`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-charcoal"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to {projectName} Meetings
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
          <Badge tone="beige">
            {MEETING_SOURCE_TYPE_LABELS[meeting.sourceType] ?? meeting.sourceType}
          </Badge>
          <Badge tone="beige">
            {MEETING_PLATFORM_LABELS[meeting.platform ?? 'manual'] ??
              meeting.platform ??
              'Manual'}
          </Badge>
        </div>
      </div>

      {/* Header card */}
      <Card>
        <CardHeader className="border-b border-beige">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <CardTitle className="text-xl">{meeting.title}</CardTitle>
              <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatDateTimeShort(meeting.meetingDate ?? meeting.heldAt)}
                </span>
                {meeting.duration ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {meeting.duration} min
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  {meeting.participants.length > 0
                    ? meeting.participants.join(', ')
                    : 'No participants listed'}
                </span>
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {canWrite ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setEditOpen(true)}
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit Metadata
                </Button>
              ) : null}

              {canDelete ? (
                confirmDelete ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="terracotta"
                      disabled={busyAction === 'delete'}
                      onClick={handleDeleteMeeting}
                    >
                      {busyAction === 'delete' ? 'Deleting...' : 'Confirm Delete'}
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-terracotta" aria-hidden="true" />
                    Delete
                  </Button>
                )
              ) : null}
            </div>
          </div>
        </CardHeader>

        {meeting.description ? (
          <CardContent className="pt-4 text-sm text-graphite">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Meeting Notes
            </p>
            <p className="mt-1 whitespace-pre-line">{meeting.description}</p>
          </CardContent>
        ) : null}
      </Card>

      {/* Alerts / Processing Recovery */}
      {effectiveStatus === 'failed' || meeting.processingError ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-terracotta/50 bg-terracotta/10 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2.5 text-xs text-charcoal">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-terracotta"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Transcript processing failed</p>
              <p className="mt-0.5">
                {meeting.processingError ||
                  'The last ingestion attempt did not complete cleanly. Upload a corrected file, paste text, or retry.'}
              </p>
            </div>
          </div>
          {canWrite && (meeting.sources?.length ?? 0) > 0 ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busyAction === 'retry'}
              onClick={handleRetryProcessing}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${busyAction === 'retry' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Retry Extraction
            </Button>
          ) : null}
        </div>
      ) : null}

      {feedbackError ? (
        <div
          role="alert"
          className="rounded-xl border border-terracotta/50 bg-terracotta/10 px-4 py-3 text-xs text-charcoal"
        >
          {feedbackError}
        </div>
      ) : null}

      {feedbackNotice ? (
        <div className="flex items-center gap-2 rounded-xl border border-olive/40 bg-sage/45 px-4 py-3 text-xs text-charcoal">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-olive" aria-hidden="true" />
          <span>{feedbackNotice}</span>
        </div>
      ) : null}

      <MeetingIntelligenceDashboard
        meetingId={meeting.id}
        projectId={meeting.projectId}
        transcriptReady={effectiveStatus === 'completed'}
        transcriptLength={(meeting.transcriptText ?? '').trim().length}
        canWrite={canWrite}
        overviewSlot={
          <>
            {/* Transcript Ingestion Studio */}
            {canWrite ? (
              <Card>
                <CardHeader className="border-b border-beige">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle>Transcript &amp; Source Ingestion</CardTitle>
                      <CardDescription>
                        Upload transcript/document files (.txt, .vtt, .srt, .pdf, .docx)
                        into private storage or paste transcript text directly. Audio
                        uploads (.mp3, .wav, .m4a, .webm) stage securely for future
                        transcription.
                      </CardDescription>
                    </div>

                    <div className="inline-flex rounded-lg border border-beige bg-ivory p-0.5">
                      <button
                        type="button"
                        onClick={() => setIngestionMode('upload')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          ingestionMode === 'upload'
                            ? 'bg-surface text-charcoal shadow-xs'
                            : 'text-muted hover:text-charcoal'
                        }`}
                      >
                        <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                        Upload File
                      </button>
                      <button
                        type="button"
                        onClick={() => setIngestionMode('paste')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          ingestionMode === 'paste'
                            ? 'bg-surface text-charcoal shadow-xs'
                            : 'text-muted hover:text-charcoal'
                        }`}
                      >
                        <Type className="h-3.5 w-3.5" aria-hidden="true" />
                        Paste Text
                      </button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-5">
                  {ingestionMode === 'upload' ? (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-dashed border-olive/50 bg-ivory/40 p-5">
                        <Label
                          htmlFor="meeting-source-upload"
                          className="block text-sm font-medium text-charcoal"
                        >
                          Select transcript, document, or audio file
                        </Label>
                        <p className="mt-1 text-xs text-muted">
                          Supported: .txt, .vtt, .srt (max 5 MB) · .pdf, .docx (max 10 MB)
                          · .mp3, .wav, .m4a, .webm (max 50 MB, storage staged).
                        </p>
                        <input
                          id="meeting-source-upload"
                          type="file"
                          accept=".txt,.vtt,.srt,.md,.json,.pdf,.docx,.mp3,.wav,.m4a,.webm"
                          onChange={handleFileSelected}
                          disabled={busyAction === 'upload'}
                          className="mt-3 block w-full cursor-pointer rounded-lg border border-beige bg-surface p-2 text-xs text-graphite file:mr-3 file:rounded-md file:border-0 file:bg-ivory file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-charcoal"
                        />

                        {selectedFile ? (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-beige bg-surface px-3 py-2 text-xs">
                            <div className="flex items-center gap-2 text-charcoal">
                              {selectedFile.name.match(/\.(mp3|wav|m4a|webm)$/i) ? (
                                <FileAudio
                                  className="h-4 w-4 text-olive"
                                  aria-hidden="true"
                                />
                              ) : (
                                <FileUp
                                  className="h-4 w-4 text-olive"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="font-medium">{selectedFile.name}</span>
                              <span className="text-muted">
                                ({formatFileSize(selectedFile.size)})
                              </span>
                            </div>

                            <Button
                              type="button"
                              size="sm"
                              disabled={busyAction === 'upload'}
                              onClick={handleUploadSubmit}
                            >
                              {busyAction === 'upload' ? (
                                <>
                                  <Loader2
                                    className="h-3.5 w-3.5 animate-spin"
                                    aria-hidden="true"
                                  />
                                  Processing...
                                </>
                              ) : (
                                'Upload & Extract'
                              )}
                            </Button>
                          </div>
                        ) : null}

                        {busyAction === 'upload' ? (
                          <div className="mt-4 space-y-1.5">
                            <div className="flex items-center justify-between text-xs text-muted">
                              <span>{uploadStage || 'Processing upload...'}</span>
                              <span>{uploadPercent}%</span>
                            </div>
                            <div
                              role="progressbar"
                              aria-valuenow={uploadPercent}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              className="h-2 w-full overflow-hidden rounded-full bg-beige"
                            >
                              <div
                                className="h-full rounded-full bg-olive transition-all"
                                style={{ width: `${uploadPercent}%` }}
                              />
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handlePasteSubmit} className="space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="paste-transcript-editor">
                          Meeting transcript text
                        </Label>
                        <p className="text-xs text-muted">
                          Supports speaker prefixes (e.g., `[00:04:12] Client Lead: ...`
                          or `Name: ...`) and plain multi-paragraph notes.
                        </p>
                        <Textarea
                          id="paste-transcript-editor"
                          rows={10}
                          value={pasteText}
                          onChange={(e) => setPasteText(e.target.value)}
                          placeholder="Paste meeting transcript here..."
                          className="font-mono text-xs"
                        />
                      </div>
                      <div className="flex justify-end">
                        <Button type="submit" disabled={busyAction === 'paste'}>
                          {busyAction === 'paste' ? (
                            <>
                              <Loader2
                                className="h-4 w-4 animate-spin"
                                aria-hidden="true"
                              />
                              Normalizing...
                            </>
                          ) : (
                            'Save & Normalize Transcript'
                          )}
                        </Button>
                      </div>
                    </form>
                  )}
                </CardContent>
              </Card>
            ) : null}

            <MeetingAnalysisPanel
              meetingId={meeting.id}
              projectId={meeting.projectId}
              transcriptReady={effectiveStatus === 'completed'}
              transcriptLength={(meeting.transcriptText ?? '').trim().length}
              canWrite={canWrite}
            />
          </>
        }
        transcriptSlot={
          <TranscriptViewer
            meetingId={meeting.id}
            transcriptText={meeting.transcriptText ?? null}
            parsedSegments={meeting.parsedSegments ?? []}
            transcriptMetadata={meeting.transcriptMetadata ?? null}
            sources={meeting.sources ?? []}
          />
        }
      />

      <CreateMeetingDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        projectId={meeting.projectId}
        initialMeeting={meeting}
        onSaved={(updated) => {
          setMeeting(updated);
          router.refresh();
        }}
      />
    </div>
  );
}
