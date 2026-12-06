'use client';

import * as React from 'react';
import { Calendar, FileUp, MessagesSquare, Users, VideoOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { DemoBanner } from '@/components/shared/demo-banner';
import { UploadTranscriptDialog } from '@/components/meetings/upload-transcript-dialog';
import { MEETING_STATUS_META } from '@/lib/constants/statuses';
import { DEMO_MEETINGS } from '@/lib/data/demo-data';
import { formatDateShort } from '@/lib/utils/format';
import type { Meeting } from '@/types';

export function MeetingsView() {
  const [meetings, setMeetings] = React.useState<Meeting[]>(DEMO_MEETINGS);
  const [selectedId, setSelectedId] = React.useState<string>(DEMO_MEETINGS[0]?.id ?? '');
  const [uploadOpen, setUploadOpen] = React.useState(false);

  const selectedMeeting =
    meetings.find((m) => m.id === selectedId) ?? meetings[0] ?? null;

  return (
    <div className="space-y-6">
      <DemoBanner
        title="Meetings & Transcript Pipeline (Preview)"
        description="Live Google Meet bots and Whisper audio transcription are NOT connected in Phase 1. You can preview transcript validation using Upload Transcript."
      />

      <div className="flex flex-col gap-3 rounded-xl border border-beige bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-beige bg-ivory text-terracotta">
            <VideoOff className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-medium text-charcoal">
              Google Meet Integration: Planned (Not Connected)
            </p>
            <p className="text-xs text-muted">
              Automated meeting capture is scheduled for Phase 9. Manual transcript upload
              is the Phase 3 entry path.
            </p>
          </div>
        </div>

        <Button onClick={() => setUploadOpen(true)}>
          <FileUp className="h-4 w-4" aria-hidden="true" />
          Upload Transcript
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-2">
          {meetings.map((meeting) => {
            const meta = MEETING_STATUS_META[meeting.status];
            const isSelected = selectedMeeting?.id === meeting.id;
            return (
              <button
                key={meeting.id}
                type="button"
                onClick={() => setSelectedId(meeting.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-charcoal bg-surface shadow-xs'
                    : 'border-beige bg-surface hover:border-olive/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone={meta.tone}>{meta.label}</Badge>
                  <span className="text-xs text-muted">
                    {formatDateShort(meeting.heldAt)}
                  </span>
                </div>
                <p className="mt-2 font-medium text-charcoal">{meeting.title}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted">
                  {meeting.summary ?? 'No summary generated yet.'}
                </p>
              </button>
            );
          })}
        </div>

        <Card className="lg:col-span-3">
          {selectedMeeting ? (
            <>
              <CardHeader className="border-b border-beige">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone={MEETING_STATUS_META[selectedMeeting.status].tone}>
                    {MEETING_STATUS_META[selectedMeeting.status].label}
                  </Badge>
                  <Badge tone="beige">Sample Meeting Record</Badge>
                </div>
                <CardTitle className="mt-2 text-lg">{selectedMeeting.title}</CardTitle>
                <CardDescription className="flex flex-wrap gap-4 pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {formatDateShort(selectedMeeting.heldAt)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    {selectedMeeting.participants.length > 0
                      ? selectedMeeting.participants.join(', ')
                      : 'No participants listed'}
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 pt-5">
                <div className="rounded-lg border border-beige bg-ivory/60 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Processing Pipeline Status (Placeholder)
                  </p>
                  <p className="mt-1.5 text-sm text-charcoal">
                    {selectedMeeting.summary ??
                      'Awaiting OpenRouter summarization & requirement extraction.'}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Transcript Excerpt
                  </p>
                  <div className="rounded-lg border border-beige bg-canvas p-4 font-mono text-xs leading-relaxed text-graphite">
                    {selectedMeeting.transcriptPreview ??
                      'No transcript uploaded for this meeting yet.'}
                  </div>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="py-12 text-center text-sm text-muted">
              <MessagesSquare className="mx-auto mb-2 h-6 w-6 text-olive" />
              Select a meeting to inspect its transcript layout.
            </CardContent>
          )}
        </Card>
      </div>

      <UploadTranscriptDialog
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploadedPreview={(created) => {
          setMeetings((prev) => [created, ...prev]);
          setSelectedId(created.id);
        }}
      />
    </div>
  );
}
