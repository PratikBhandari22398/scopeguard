'use client';

import * as React from 'react';
import { AlertCircle, CheckSquare, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState } from '@/components/shared/empty-state';
import {
  ACTION_ITEM_PRIORITY_META,
  ACTION_ITEM_STATUS_META,
} from '@/lib/constants/statuses';
import { formatDate } from '@/lib/utils/format';
import type { ActionItem, Meeting, Project } from '@/types';
import type { ActionItemPriority, ActionItemStatus } from '@/types/database';

interface ActionItemsViewProps {
  initialItems: ActionItem[];
  projects: Project[];
  meetings?: Meeting[];
  fixedProjectId?: string;
  canWrite: boolean;
  loadError?: string | null;
}

export function ActionItemsView({
  initialItems,
  projects,
  meetings = [],
  fixedProjectId,
  canWrite,
  loadError,
}: ActionItemsViewProps) {
  const [items, setItems] = React.useState<ActionItem[]>(initialItems);
  const [projectFilter, setProjectFilter] = React.useState(fixedProjectId ?? 'all');
  const [statusFilter, setStatusFilter] = React.useState<'all' | ActionItemStatus>('all');
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [showCreate, setShowCreate] = React.useState(false);
  const [createProjectId, setCreateProjectId] = React.useState(
    fixedProjectId ?? projects[0]?.id ?? '',
  );
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [assigneeName, setAssigneeName] = React.useState('');
  const [dueDate, setDueDate] = React.useState('');
  const [priority, setPriority] = React.useState<ActionItemPriority>('medium');
  const [isCreating, setIsCreating] = React.useState(false);

  const [extractMeetingId, setExtractMeetingId] = React.useState(meetings[0]?.id ?? '');
  const [isExtracting, setIsExtracting] = React.useState(false);

  const refreshList = React.useCallback(async () => {
    const endpoint = fixedProjectId
      ? `/api/projects/${fixedProjectId}/action-items?pageSize=100`
      : '/api/action-items?pageSize=100';
    const res = await fetch(endpoint, { cache: 'no-store' }).catch(() => null);
    if (!res?.ok) return;
    const json = await res.json().catch(() => ({}));
    if (Array.isArray(json.items)) setItems(json.items);
  }, [fixedProjectId]);

  const filtered = React.useMemo(() => {
    return items.filter((item) => {
      if (
        !fixedProjectId &&
        projectFilter !== 'all' &&
        item.projectId !== projectFilter
      ) {
        return false;
      }
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      return true;
    });
  }, [items, fixedProjectId, projectFilter, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const pid = fixedProjectId ?? createProjectId;
    if (!pid) return;
    setIsCreating(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${pid}/action-items`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title,
          description: description.trim() || null,
          assigneeName: assigneeName.trim() || null,
          dueDate: dueDate ? new Date(dueDate).toISOString() : null,
          priority,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: json?.error?.message ?? 'Failed to create action item.',
        });
        return;
      }
      setTitle('');
      setDescription('');
      setAssigneeName('');
      setDueDate('');
      setPriority('medium');
      setShowCreate(false);
      setFeedback({ type: 'success', message: 'Action item added.' });
      await refreshList();
    } finally {
      setIsCreating(false);
    }
  };

  const handleExtractFromMeeting = async () => {
    if (!extractMeetingId) {
      setFeedback({
        type: 'error',
        message: 'Select a meeting with a transcript first.',
      });
      return;
    }
    setIsExtracting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/meetings/${extractMeetingId}/extract-action-items`, {
        method: 'POST',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: json?.error?.message ?? 'Failed to extract action items.',
        });
        return;
      }
      const count = Array.isArray(json.created) ? json.created.length : 0;
      setFeedback({
        type: 'success',
        message: `Extracted ${count} action item(s) via ${json.model ?? 'Gemini'}.`,
      });
      await refreshList();
    } finally {
      setIsExtracting(false);
    }
  };

  const handleStatusChange = async (itemId: string, status: ActionItemStatus) => {
    const res = await fetch(`/api/action-items/${itemId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await refreshList();
    }
  };

  const handleDelete = async (itemId: string) => {
    const res = await fetch(`/api/action-items/${itemId}`, { method: 'DELETE' });
    if (res.ok) {
      setFeedback({ type: 'success', message: 'Action item deleted.' });
      await refreshList();
    }
  };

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

      {feedback ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-xs text-charcoal ${
            feedback.type === 'error'
              ? 'border-terracotta/50 bg-terracotta/10'
              : 'border-olive/50 bg-sage/30'
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-beige bg-surface p-4">
        <div className="grid flex-1 gap-3 sm:grid-cols-2">
          {!fixedProjectId ? (
            <Select
              aria-label="Filter action items by project"
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          ) : null}
          <Select
            aria-label="Filter action items by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ActionItemStatus)}
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="blocked">Blocked</option>
            <option value="completed">Completed</option>
          </Select>
        </div>

        {canWrite ? (
          <div className="flex flex-wrap items-center gap-2">
            {meetings.length > 0 ? (
              <>
                <Select
                  aria-label="Select meeting to extract action items"
                  value={extractMeetingId}
                  onChange={(e) => setExtractMeetingId(e.target.value)}
                  className="w-48"
                >
                  {meetings.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isExtracting}
                  onClick={() => void handleExtractFromMeeting()}
                >
                  <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  {isExtracting ? 'Extracting...' : 'Extract from Meeting'}
                </Button>
              </>
            ) : null}
            <Button type="button" onClick={() => setShowCreate((v) => !v)}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              New Action Item
            </Button>
          </div>
        ) : null}
      </div>

      {showCreate && canWrite ? (
        <Card className="border-beige bg-surface">
          <CardHeader>
            <CardTitle className="text-base">Add Action Item</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => void handleCreate(e)}
              className="grid gap-4 md:grid-cols-2"
            >
              {!fixedProjectId ? (
                <div className="space-y-1.5 md:col-span-2">
                  <label className="text-xs font-medium text-charcoal">Project</label>
                  <Select
                    value={createProjectId}
                    onChange={(e) => setCreateProjectId(e.target.value)}
                    required
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </Select>
                </div>
              ) : null}
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-charcoal">Task Title</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Confirm Okta metadata URL with client IT"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-charcoal">Owner</label>
                <Input
                  value={assigneeName}
                  onChange={(e) => setAssigneeName(e.target.value)}
                  placeholder="e.g. Priya Nair"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-charcoal">Due Date</label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-charcoal">Priority</label>
                <Select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as ActionItemPriority)}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </Select>
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-medium text-charcoal">Details</label>
                <Textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Additional context or acceptance notes..."
                />
              </div>
              <div className="flex justify-end gap-2 md:col-span-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowCreate(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? 'Saving...' : 'Save Action Item'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No action items tracked yet"
          description="Add manual follow-up tasks or extract commitments directly from meeting transcripts using Gemini."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const statusMeta = ACTION_ITEM_STATUS_META[item.status];
            const priorityMeta = ACTION_ITEM_PRIORITY_META[item.priority ?? 'medium'];
            return (
              <Card key={item.id} className="border-beige bg-surface">
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      <Badge tone={priorityMeta.tone}>{priorityMeta.label}</Badge>
                      {item.isOverdue ? (
                        <Badge tone="terracotta">
                          <AlertCircle className="mr-1 h-3 w-3" aria-hidden="true" />
                          Overdue
                        </Badge>
                      ) : null}
                      {item.requirementCode ? (
                        <Badge tone="beige">{item.requirementCode}</Badge>
                      ) : null}
                    </div>
                    <p className="font-medium text-charcoal">{item.title}</p>
                    {item.description ? (
                      <p className="text-xs text-muted">{item.description}</p>
                    ) : null}
                    {item.sourceQuote ? (
                      <blockquote className="rounded border border-beige/70 bg-ivory px-2.5 py-1.5 text-[11px] italic text-charcoal">
                        &ldquo;{item.sourceQuote}&rdquo;
                        {item.speaker ? ` — ${item.speaker}` : ''}
                      </blockquote>
                    ) : null}
                    <div className="flex flex-wrap gap-3 text-[11px] text-muted">
                      {item.projectName ? <span>{item.projectName}</span> : null}
                      <span>Owner: {item.assigneeName ?? 'Unassigned'}</span>
                      {item.dueDate ? <span>Due: {formatDate(item.dueDate)}</span> : null}
                    </div>
                  </div>

                  {canWrite ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <Select
                        aria-label={`Status for ${item.title}`}
                        value={item.status}
                        onChange={(e) =>
                          void handleStatusChange(
                            item.id,
                            e.target.value as ActionItemStatus,
                          )
                        }
                        className="h-8 w-36 text-xs"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="blocked">Blocked</option>
                        <option value="completed">Completed</option>
                      </Select>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        aria-label={`Delete action item ${item.title}`}
                        className="rounded p-1.5 text-muted hover:bg-ivory hover:text-terracotta"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
