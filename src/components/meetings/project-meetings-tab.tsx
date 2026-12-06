'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Calendar,
  Clock,
  Edit3,
  FileText,
  MessagesSquare,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { LoadingState } from '@/components/shared/loading-state';
import { CreateMeetingDialog } from '@/components/meetings/create-meeting-dialog';
import { useDebounce } from '@/hooks/use-debounce';
import {
  MEETING_PLATFORM_LABELS,
  MEETING_SOURCE_TYPE_LABELS,
  MEETING_STATUS_META,
} from '@/lib/constants/statuses';
import { formatDateTimeShort } from '@/lib/utils/format';
import type { Meeting, PaginatedMeetingsResult } from '@/types';
import type { MeetingStatus } from '@/types/database';

interface ProjectMeetingsTabProps {
  projectId: string;
  canWrite: boolean;
  canDelete: boolean;
}

export function ProjectMeetingsTab({
  projectId,
  canWrite,
  canDelete,
}: ProjectMeetingsTabProps) {
  const [result, setResult] = React.useState<PaginatedMeetingsResult>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 10,
    totalPages: 1,
  });
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<MeetingStatus | 'all'>('all');
  const [dateFrom, setDateFrom] = React.useState('');
  const [dateTo, setDateTo] = React.useState('');
  const [sort, setSort] = React.useState<'newest' | 'oldest'>('newest');
  const [page, setPage] = React.useState(1);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = React.useState(0);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingMeeting, setEditingMeeting] = React.useState<Meeting | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 250);

  const triggerReload = React.useCallback(() => {
    setLoading(true);
    setError(null);
    setRefreshNonce((n) => n + 1);
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (statusFilter !== 'all') params.set('processingStatus', statusFilter);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    params.set('sort', sort);
    params.set('page', String(page));
    params.set('pageSize', '10');

    fetch(`/api/projects/${projectId}/meetings?${params.toString()}`, {
      cache: 'no-store',
    })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (!response.ok) {
          setError(payload?.error?.message ?? 'Unable to load project meetings.');
          return;
        }
        setError(null);
        setResult(payload);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : 'Network error while loading meetings.',
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    projectId,
    debouncedSearch,
    statusFilter,
    dateFrom,
    dateTo,
    sort,
    page,
    refreshNonce,
  ]);

  const handleDelete = async (meetingId: string) => {
    setDeletingId(meetingId);
    setError(null);
    try {
      const response = await fetch(`/api/meetings/${meetingId}`, {
        method: 'DELETE',
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload?.error?.message ?? 'Unable to delete meeting.');
        return;
      }
      setConfirmDeleteId(null);
      triggerReload();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Network error while deleting meeting.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-beige bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-charcoal">
            Project Meetings &amp; Transcripts ({result.total})
          </h2>
          <p className="text-xs text-muted">
            Capture client sessions, paste transcripts, or ingest `.txt`, `.vtt`, `.srt`,
            `.pdf`, and `.docx` files into isolated project storage.
          </p>
        </div>

        {canWrite ? (
          <Button
            type="button"
            onClick={() => {
              setEditingMeeting(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New Meeting
          </Button>
        ) : null}
      </div>

      {/* Filters toolbar */}
      <div className="grid gap-3 rounded-xl border border-beige bg-surface p-4 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search meeting title, platform, or agenda..."
            aria-label="Search meetings"
            className="pl-9"
          />
        </div>

        <div className="md:col-span-2">
          <Select
            aria-label="Filter by processing status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as MeetingStatus | 'all');
              setPage(1);
            }}
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
          </Select>
        </div>

        <div className="md:col-span-2">
          <Input
            type="date"
            aria-label="Filter meetings from date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="md:col-span-2">
          <Input
            type="date"
            aria-label="Filter meetings to date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
          />
        </div>

        <div className="md:col-span-2">
          <Select
            aria-label="Sort meetings"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as 'newest' | 'oldest');
              setPage(1);
            }}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
          </Select>
        </div>
      </div>

      {loading ? (
        <LoadingState title="Loading project meetings..." />
      ) : error ? (
        <ErrorState
          title="Unable to load meetings"
          description={error}
          onRetry={triggerReload}
        />
      ) : result.items.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="No meetings match this view"
          description={
            search || statusFilter !== 'all' || dateFrom || dateTo
              ? 'Adjust your search or date filters to see all project meetings.'
              : 'Create your first meeting to paste transcripts or upload VTT, SRT, TXT, PDF, or DOCX files.'
          }
          action={
            canWrite ? (
              <Button
                type="button"
                onClick={() => {
                  setEditingMeeting(null);
                  setDialogOpen(true);
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create Meeting
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {result.items.map((meeting) => {
            const effectiveStatus = meeting.processingStatus ?? meeting.status;
            const statusMeta =
              MEETING_STATUS_META[effectiveStatus] ?? MEETING_STATUS_META.pending;
            const platformLabel =
              MEETING_PLATFORM_LABELS[meeting.platform ?? 'manual'] ??
              meeting.platform ??
              'Manual';
            const sourceLabel =
              MEETING_SOURCE_TYPE_LABELS[meeting.sourceType] ?? meeting.sourceType;

            return (
              <Card key={meeting.id} className="transition-colors hover:border-olive/60">
                <CardHeader className="pb-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                        <Badge tone="beige">{sourceLabel}</Badge>
                        <Badge tone="beige">{platformLabel}</Badge>
                      </div>
                      <CardTitle className="text-base">
                        <Link
                          href={`/projects/${projectId}/meetings/${meeting.id}`}
                          className="text-charcoal hover:underline"
                        >
                          {meeting.title}
                        </Link>
                      </CardTitle>
                      <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatDateTimeShort(meeting.meetingDate ?? meeting.heldAt)}
                        </span>
                        {meeting.duration ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            {meeting.duration} min
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          {meeting.participants.length > 0
                            ? meeting.participants.slice(0, 3).join(', ') +
                              (meeting.participants.length > 3
                                ? ` +${meeting.participants.length - 3}`
                                : '')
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
                          onClick={() => {
                            setEditingMeeting(meeting);
                            setDialogOpen(true);
                          }}
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                      ) : null}

                      {canDelete ? (
                        confirmDeleteId === meeting.id ? (
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="terracotta"
                              disabled={deletingId === meeting.id}
                              onClick={() => void handleDelete(meeting.id)}
                            >
                              {deletingId === meeting.id ? 'Deleting...' : 'Confirm'}
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmDeleteId(meeting.id)}
                            aria-label={`Delete ${meeting.title}`}
                          >
                            <Trash2
                              className="h-3.5 w-3.5 text-terracotta"
                              aria-hidden="true"
                            />
                          </Button>
                        )
                      ) : null}

                      <Link
                        href={`/projects/${projectId}/meetings/${meeting.id}`}
                        className={buttonVariants({ size: 'sm' })}
                      >
                        <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                        Transcript &amp; Files
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-2 pt-0 text-xs">
                  {meeting.processingError ? (
                    <div className="rounded-lg border border-terracotta/40 bg-terracotta/10 px-3 py-2 text-charcoal">
                      Processing failed: {meeting.processingError}
                    </div>
                  ) : null}
                  {meeting.description ? (
                    <p className="text-graphite">{meeting.description}</p>
                  ) : null}
                  {meeting.transcriptPreview ? (
                    <p className="line-clamp-2 rounded-lg border border-beige bg-canvas px-3 py-2 font-mono text-[11px] text-muted">
                      {meeting.transcriptPreview}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}

          {result.totalPages > 1 ? (
            <div className="flex items-center justify-between pt-2 text-xs text-muted">
              <span>
                Page {result.page} of {result.totalPages} ({result.total} total)
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={page >= result.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      <CreateMeetingDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setEditingMeeting(null);
        }}
        projectId={projectId}
        initialMeeting={editingMeeting}
        onSaved={() => {
          triggerReload();
        }}
      />
    </div>
  );
}
