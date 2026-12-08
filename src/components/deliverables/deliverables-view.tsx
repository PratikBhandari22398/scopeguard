'use client';

import * as React from 'react';
import { CheckSquare, PackageCheck, Plus, Square, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState } from '@/components/shared/empty-state';
import { DELIVERABLE_STATUS_META } from '@/lib/constants/statuses';
import { formatDate } from '@/lib/utils/format';
import type { Deliverable, Project, Requirement } from '@/types';
import type { DeliverableStatus } from '@/types/database';

interface DeliverablesViewProps {
  initialItems: Deliverable[];
  projects: Project[];
  requirements?: Requirement[];
  fixedProjectId?: string;
  canWrite: boolean;
  loadError?: string | null;
}

export function DeliverablesView({
  initialItems,
  projects,
  requirements = [],
  fixedProjectId,
  canWrite,
  loadError,
}: DeliverablesViewProps) {
  const [items, setItems] = React.useState<Deliverable[]>(initialItems);
  const [projectFilter, setProjectFilter] = React.useState(fixedProjectId ?? 'all');
  const [statusFilter, setStatusFilter] = React.useState<'all' | DeliverableStatus>(
    'all',
  );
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
  const [ownerName, setOwnerName] = React.useState('');
  const [dueDate, setDueDate] = React.useState('');
  const [requirementId, setRequirementId] = React.useState('');
  const [criteriaText, setCriteriaText] = React.useState('');
  const [isCreating, setIsCreating] = React.useState(false);
  const [newCriterionById, setNewCriterionById] = React.useState<Record<string, string>>(
    {},
  );

  const refreshList = React.useCallback(async () => {
    const endpoint = fixedProjectId
      ? `/api/projects/${fixedProjectId}/deliverables?pageSize=100`
      : '/api/deliverables?pageSize=100';
    const res = await fetch(endpoint, { cache: 'no-store' }).catch(() => null);
    if (!res?.ok) return;
    const json = await res.json().catch(() => ({}));
    if (Array.isArray(json.items)) setItems(json.items);
  }, [fixedProjectId]);

  const filtered = React.useMemo(() => {
    return items.filter((d) => {
      if (!fixedProjectId && projectFilter !== 'all' && d.projectId !== projectFilter) {
        return false;
      }
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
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
      const criteria = criteriaText
        .split('\n')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      const res = await fetch(`/api/projects/${pid}/deliverables`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title,
          description: description.trim() || null,
          ownerName: ownerName.trim() || null,
          dueDate: dueDate ? new Date(dueDate).toISOString() : null,
          requirementId: requirementId || null,
          acceptanceCriteria: criteria,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: json?.error?.message ?? 'Failed to create deliverable.',
        });
        return;
      }
      setTitle('');
      setDescription('');
      setOwnerName('');
      setDueDate('');
      setRequirementId('');
      setCriteriaText('');
      setShowCreate(false);
      setFeedback({ type: 'success', message: 'Deliverable created.' });
      await refreshList();
    } finally {
      setIsCreating(false);
    }
  };

  const handlePatch = async (deliverableId: string, payload: Record<string, unknown>) => {
    setFeedback(null);
    const res = await fetch(`/api/deliverables/${deliverableId}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      setFeedback({
        type: 'error',
        message: json?.error?.message ?? 'Failed to update deliverable.',
      });
      return;
    }
    await refreshList();
  };

  const handleDelete = async (deliverableId: string) => {
    const res = await fetch(`/api/deliverables/${deliverableId}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setFeedback({ type: 'success', message: 'Deliverable removed.' });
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
              aria-label="Filter deliverables by project"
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
            aria-label="Filter deliverables by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | DeliverableStatus)}
          >
            <option value="all">All Deliverable States</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="blocked">Blocked</option>
          </Select>
        </div>

        {canWrite ? (
          <Button type="button" onClick={() => setShowCreate((v) => !v)}>
            <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
            New Deliverable
          </Button>
        ) : null}
      </div>

      {showCreate && canWrite ? (
        <Card className="border-beige bg-surface">
          <CardHeader>
            <CardTitle className="text-base">Create Deliverable</CardTitle>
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
                <label className="text-xs font-medium text-charcoal">Title</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Production SSO & RBAC Release"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-charcoal">Owner</label>
                <Input
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Alex Rivera"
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
              {requirements.length > 0 ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-charcoal">
                    Linked Requirement (optional)
                  </label>
                  <Select
                    value={requirementId}
                    onChange={(e) => setRequirementId(e.target.value)}
                  >
                    <option value="">None</option>
                    {requirements.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} · {r.title}
                      </option>
                    ))}
                  </Select>
                </div>
              ) : null}
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-medium text-charcoal">Description</label>
                <Textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Scope & release details..."
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-medium text-charcoal">
                  Acceptance Criteria (one per line)
                </label>
                <Textarea
                  rows={3}
                  value={criteriaText}
                  onChange={(e) => setCriteriaText(e.target.value)}
                  placeholder={
                    'Okta SAML login verified in staging\nRole permissions audited'
                  }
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
                  {isCreating ? 'Creating...' : 'Save Deliverable'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon={PackageCheck}
          title="No deliverables tracked yet"
          description="Create deliverables linked to requirements with measurable acceptance criteria, owners, and target due dates."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((del) => {
            const meta = DELIVERABLE_STATUS_META[del.status ?? 'pending'];
            const metCount = del.acceptanceCriteria.filter((c) => c.isMet).length;
            const totalCriteria = del.acceptanceCriteria.length;
            const computedProgress =
              totalCriteria > 0
                ? Math.round((metCount / totalCriteria) * 100)
                : del.progressPercent;

            return (
              <Card key={del.id} className="border-beige bg-surface">
                <CardHeader className="space-y-2 pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      {del.requirementCode ? (
                        <Badge tone="beige">{del.requirementCode}</Badge>
                      ) : null}
                    </div>
                    {canWrite ? (
                      <button
                        type="button"
                        onClick={() => void handleDelete(del.id)}
                        aria-label={`Delete deliverable ${del.title}`}
                        className="rounded p-1 text-muted hover:bg-ivory hover:text-terracotta"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : null}
                  </div>
                  <CardTitle className="text-base text-charcoal">{del.title}</CardTitle>
                  <div className="flex flex-wrap gap-3 text-xs text-muted">
                    {del.projectName ? <span>{del.projectName}</span> : null}
                    {del.ownerName ? <span>Owner: {del.ownerName}</span> : null}
                    {del.dueDate ? <span>Due: {formatDate(del.dueDate)}</span> : null}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {del.description ? (
                    <p className="text-xs leading-relaxed text-muted">
                      {del.description}
                    </p>
                  ) : null}

                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-charcoal">Progress</span>
                      <span className="text-muted">{computedProgress}%</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-ivory">
                      <div
                        className="h-full rounded-full bg-olive transition-all"
                        style={{ width: `${computedProgress}%` }}
                      />
                    </div>
                  </div>

                  {canWrite ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        aria-label={`Status for ${del.title}`}
                        value={del.status}
                        onChange={(e) =>
                          void handlePatch(del.id, { status: e.target.value })
                        }
                        className="h-8 w-40 text-xs"
                      >
                        <option value="pending">Pending</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="blocked">Blocked</option>
                      </Select>
                    </div>
                  ) : null}

                  <div className="space-y-2 border-t border-beige/70 pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                      Acceptance Criteria ({metCount}/{totalCriteria})
                    </p>
                    {del.acceptanceCriteria.map((ac) => (
                      <button
                        key={ac.id}
                        type="button"
                        disabled={!canWrite}
                        onClick={() =>
                          void handlePatch(del.id, {
                            toggleCriterion: { id: ac.id, isMet: !ac.isMet },
                          })
                        }
                        className="flex w-full items-start gap-2 rounded-lg border border-beige/70 bg-ivory/60 px-2.5 py-2 text-left text-xs text-charcoal hover:border-olive/50 disabled:cursor-default"
                      >
                        {ac.isMet ? (
                          <CheckSquare
                            className="mt-0.5 h-4 w-4 shrink-0 text-olive"
                            aria-hidden="true"
                          />
                        ) : (
                          <Square
                            className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                            aria-hidden="true"
                          />
                        )}
                        <span className={ac.isMet ? 'line-through text-muted' : ''}>
                          {ac.statement}
                        </span>
                      </button>
                    ))}

                    {canWrite ? (
                      <div className="flex gap-2 pt-1">
                        <Input
                          value={newCriterionById[del.id] ?? ''}
                          onChange={(e) =>
                            setNewCriterionById((prev) => ({
                              ...prev,
                              [del.id]: e.target.value,
                            }))
                          }
                          placeholder="Add acceptance criterion..."
                          className="h-8 text-xs"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const stmt = (newCriterionById[del.id] ?? '').trim();
                            if (!stmt) return;
                            setNewCriterionById((prev) => ({ ...prev, [del.id]: '' }));
                            void handlePatch(del.id, { addCriterionStatement: stmt });
                          }}
                        >
                          Add
                        </Button>
                      </div>
                    ) : null}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
