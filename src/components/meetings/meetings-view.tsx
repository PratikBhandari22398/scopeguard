'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Calendar,
  FolderKanban,
  MessagesSquare,
  Plus,
  Search,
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
import { CreateMeetingDialog } from '@/components/meetings/create-meeting-dialog';
import {
  MEETING_PLATFORM_LABELS,
  MEETING_SOURCE_TYPE_LABELS,
  MEETING_STATUS_META,
} from '@/lib/constants/statuses';
import { formatDateTimeShort } from '@/lib/utils/format';
import type { Meeting, Project } from '@/types';

interface MeetingsViewProps {
  initialMeetings: Meeting[];
  projects: Project[];
  canWrite: boolean;
  loadError?: string | null;
}

export function MeetingsView({
  initialMeetings,
  projects,
  canWrite,
  loadError,
}: MeetingsViewProps) {
  const router = useRouter();
  const [selectedProjectId, setSelectedProjectId] = React.useState<string>(
    projects[0]?.id ?? '',
  );
  const [createOpen, setCreateOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [projectFilter, setProjectFilter] = React.useState('all');
  const [statusFilter, setStatusFilter] = React.useState('all');
  const [sortBy, setSortBy] = React.useState<'newest' | 'oldest' | 'title'>('newest');

  const projectMap = React.useMemo(() => {
    const map = new Map<string, Project>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const filteredMeetings = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = initialMeetings.filter((meeting) => {
      if (projectFilter !== 'all' && meeting.projectId !== projectFilter) {
        return false;
      }
      const effectiveStatus = meeting.processingStatus ?? meeting.status;
      if (statusFilter !== 'all' && effectiveStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const projectName = projectMap.get(meeting.projectId)?.name ?? '';
      return (
        meeting.title.toLowerCase().includes(q) ||
        (meeting.description ?? '').toLowerCase().includes(q) ||
        (meeting.transcriptPreview ?? '').toLowerCase().includes(q) ||
        projectName.toLowerCase().includes(q) ||
        meeting.participants.some((p) => p.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      const timeA = new Date(a.meetingDate ?? a.heldAt ?? a.createdAt).getTime();
      const timeB = new Date(b.meetingDate ?? b.heldAt ?? b.createdAt).getTime();
      return sortBy === 'oldest' ? timeA - timeB : timeB - timeA;
    });
  }, [initialMeetings, projectFilter, statusFilter, searchQuery, sortBy, projectMap]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || projectFilter !== 'all' || statusFilter !== 'all';

  return (
    <div className="space-y-6">
      {loadError ? (
        <div
          role="alert"
          className="rounded-xl border border-terracotta/50 bg-terracotta/10 px-4 py-3 text-xs text-charcoal"
        >
          {loadError}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-xl border border-beige bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-charcoal">Meeting History</p>
          <p className="text-xs text-muted">
            Open any meeting to upload transcripts, review AI summaries, and approve scope
            changes.
          </p>
        </div>

        {canWrite && projects.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Target project for new meeting"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-52"
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </Select>
            <Button type="button" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Meeting
            </Button>
          </div>
        ) : null}
      </div>

      {initialMeetings.length > 0 ? (
        <div className="grid gap-3 rounded-xl border border-beige bg-surface p-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              aria-label="Search meetings"
              placeholder="Search title, attendee, transcript..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
          <Select
            aria-label="Filter by project"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
          >
            <option value="all">All projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending transcript</option>
            <option value="processing">Processing</option>
            <option value="completed">Transcript ready</option>
            <option value="failed">Failed</option>
          </Select>
          <Select
            aria-label="Sort meetings"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'title')}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="title">Title (A–Z)</option>
          </Select>
        </div>
      ) : null}

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Create a project first"
          description="Meetings and transcript files live inside organization projects. Create your first project to start capturing client meetings."
          action={
            <Link href="/projects" className={buttonVariants()}>
              Go to Projects
            </Link>
          }
        />
      ) : initialMeetings.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="No meetings recorded yet"
          description="Create a meeting in any active project to paste transcripts or ingest .txt, .vtt, .srt, .pdf, and .docx sources."
          action={
            canWrite ? (
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create First Meeting
              </Button>
            ) : undefined
          }
        />
      ) : filteredMeetings.length === 0 && hasActiveFilters ? (
        <EmptyState
          icon={Search}
          title="No matching meetings"
          description="Try clearing your search query or filters to see all meetings."
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearchQuery('');
                setProjectFilter('all');
                setStatusFilter('all');
              }}
            >
              Reset filters
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredMeetings.map((meeting) => {
            const effectiveStatus = meeting.processingStatus ?? meeting.status;
            const statusMeta =
              MEETING_STATUS_META[effectiveStatus] ?? MEETING_STATUS_META.pending;
            const project = projectMap.get(meeting.projectId);
            return (
              <Card key={meeting.id} className="transition-colors hover:border-olive/60">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    <Badge tone="beige">
                      {MEETING_SOURCE_TYPE_LABELS[meeting.sourceType] ??
                        meeting.sourceType}
                    </Badge>
                  </div>
                  <CardTitle className="mt-1 text-base">
                    <Link
                      href={`/projects/${meeting.projectId}/meetings/${meeting.id}`}
                      className="text-charcoal hover:underline"
                    >
                      {meeting.title}
                    </Link>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {project ? `Project: ${project.name}` : 'Project Workspace'} ·{' '}
                    {MEETING_PLATFORM_LABELS[meeting.platform ?? 'manual'] ?? 'Manual'}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 pt-0 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatDateTimeShort(meeting.meetingDate ?? meeting.heldAt)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      {meeting.participants.length} participants
                    </span>
                  </div>
                  {meeting.transcriptPreview ? (
                    <p className="line-clamp-2 rounded-lg border border-beige bg-canvas p-2.5 font-mono text-[11px] text-muted">
                      {meeting.transcriptPreview}
                    </p>
                  ) : null}
                  <div className="flex items-center justify-end">
                    <Link
                      href={`/projects/${meeting.projectId}/meetings/${meeting.id}`}
                      className={buttonVariants({ size: 'sm', variant: 'outline' })}
                    >
                      Open Workspace
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {selectedProjectId ? (
        <CreateMeetingDialog
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          projectId={selectedProjectId}
          onSaved={(created) => {
            router.push(`/projects/${created.projectId}/meetings/${created.id}`);
          }}
        />
      ) : null}
    </div>
  );
}
