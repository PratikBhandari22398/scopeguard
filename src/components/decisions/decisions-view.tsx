'use client';

import * as React from 'react';
import {
  CheckCircle2,
  GitBranch,
  History,
  Plus,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState } from '@/components/shared/empty-state';
import { DECISION_LIFECYCLE_META } from '@/lib/constants/statuses';
import { formatConfidencePercent, formatDate } from '@/lib/utils/format';
import type { Decision, DecisionDashboardStats, Meeting, Project } from '@/types';
import type { DecisionLifecycleStatus } from '@/types/database';

interface DecisionsViewProps {
  initialItems: Decision[];
  initialStats: DecisionDashboardStats;
  projects: Project[];
  meetings?: Meeting[];
  fixedProjectId?: string;
  canWrite: boolean;
  loadError?: string | null;
}

export function DecisionsView({
  initialItems,
  initialStats,
  projects,
  meetings = [],
  fixedProjectId,
  canWrite,
  loadError,
}: DecisionsViewProps) {
  const [items, setItems] = React.useState<Decision[]>(initialItems);
  const [stats, setStats] = React.useState<DecisionDashboardStats>(initialStats);
  const [search, setSearch] = React.useState('');
  const [projectFilter, setProjectFilter] = React.useState(fixedProjectId ?? 'all');
  const [statusFilter, setStatusFilter] = React.useState<'all' | DecisionLifecycleStatus>(
    'all',
  );
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialItems[0]?.id ?? null,
  );
  const [selectedDetail, setSelectedDetail] = React.useState<Decision | null>(null);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [showCreateForm, setShowCreateForm] = React.useState(false);
  const [createProjectId, setCreateProjectId] = React.useState(
    fixedProjectId ?? projects[0]?.id ?? '',
  );
  const [title, setTitle] = React.useState('');
  const [rationale, setRationale] = React.useState('');
  const [decidedByLabel, setDecidedByLabel] = React.useState('');
  const [evidenceQuote, setEvidenceQuote] = React.useState('');
  const [speaker, setSpeaker] = React.useState('');
  const [timestampLabel, setTimestampLabel] = React.useState('');
  const [isCreating, setIsCreating] = React.useState(false);

  const [extractMeetingId, setExtractMeetingId] = React.useState<string>('');
  const [isExtracting, setIsExtracting] = React.useState(false);
  const [reviewNotes, setReviewNotes] = React.useState('');
  const [isUpdating, setIsUpdating] = React.useState(false);

  const refreshList = React.useCallback(async () => {
    const endpoint = fixedProjectId
      ? `/api/projects/${fixedProjectId}/decisions?pageSize=100`
      : '/api/decisions?pageSize=100';
    const res = await fetch(endpoint, { cache: 'no-store' }).catch(() => null);
    if (!res?.ok) return;
    const json = await res.json().catch(() => ({}));
    if (Array.isArray(json.items)) {
      setItems(json.items);
      setSelectedId((prev) =>
        json.items.some((d: Decision) => d.id === prev)
          ? prev
          : (json.items[0]?.id ?? null),
      );
    }
    if (json.stats) setStats(json.stats);
  }, [fixedProjectId]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((d) => {
      if (!fixedProjectId && projectFilter !== 'all' && d.projectId !== projectFilter) {
        return false;
      }
      if (statusFilter !== 'all' && d.lifecycleStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.rationale.toLowerCase().includes(q) ||
        (d.evidenceQuote ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, fixedProjectId, projectFilter, statusFilter, search]);

  const activeDecision = React.useMemo(() => {
    const base = filtered.find((d) => d.id === selectedId) ?? filtered[0] ?? null;
    if (!base) return null;
    return selectedDetail?.id === base.id ? selectedDetail : base;
  }, [filtered, selectedId, selectedDetail]);

  React.useEffect(() => {
    if (!activeDecision?.id) return;
    let cancelled = false;
    fetch(`/api/decisions/${activeDecision.id}`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!cancelled && res.ok && json.decision) {
          setSelectedDetail(json.decision);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [activeDecision?.id]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetProject = fixedProjectId ?? createProjectId;
    if (!targetProject) {
      setFeedback({ type: 'error', message: 'Select a project first.' });
      return;
    }

    setIsCreating(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${targetProject}/decisions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title,
          rationale,
          decidedByLabel: decidedByLabel || null,
          evidenceQuote: evidenceQuote || null,
          speaker: speaker || null,
          timestampLabel: timestampLabel || null,
          lifecycleStatus: 'proposed',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: json?.error?.message ?? 'Unable to save decision.',
        });
        return;
      }
      setTitle('');
      setRationale('');
      setDecidedByLabel('');
      setEvidenceQuote('');
      setSpeaker('');
      setTimestampLabel('');
      setShowCreateForm(false);
      setFeedback({ type: 'success', message: 'Decision recorded in log.' });
      await refreshList();
      if (json.decision?.id) {
        setSelectedId(json.decision.id);
        setSelectedDetail(json.decision);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleExtract = async () => {
    const targetProject =
      fixedProjectId ?? (projectFilter !== 'all' ? projectFilter : projects[0]?.id);
    if (!targetProject) {
      setFeedback({ type: 'error', message: 'Select a project to extract decisions.' });
      return;
    }

    setIsExtracting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${targetProject}/decisions/extract`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          meetingId: extractMeetingId || null,
          includeRequirements: true,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: json?.error?.message ?? 'Decision extraction failed.',
        });
        return;
      }
      const createdCount = Array.isArray(json.created) ? json.created.length : 0;
      const skippedCount =
        typeof json.skippedDuplicates === 'number' ? json.skippedDuplicates : 0;
      setFeedback({
        type: 'success',
        message: `Extracted ${createdCount} new decision(s) via ${json.model ?? 'Gemini'} (${skippedCount} duplicate(s) skipped).`,
      });
      await refreshList();
    } finally {
      setIsExtracting(false);
    }
  };

  const handleLifecycleChange = async (
    decisionId: string,
    nextStatus: DecisionLifecycleStatus,
  ) => {
    setIsUpdating(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/decisions/${decisionId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          lifecycleStatus: nextStatus,
          reviewNotes: reviewNotes.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: json?.error?.message ?? 'Failed to update decision status.',
        });
        return;
      }
      if (json.decision) {
        setSelectedDetail(json.decision);
      }
      setReviewNotes('');
      setFeedback({
        type: 'success',
        message: `Decision marked as ${DECISION_LIFECYCLE_META[nextStatus].label}.`,
      });
      await refreshList();
    } finally {
      setIsUpdating(false);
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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Total Decisions
          </p>
          <p className="mt-1 text-xl font-semibold text-charcoal">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Proposed
          </p>
          <p className="mt-1 text-xl font-semibold text-olive">{stats.proposed}</p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Accepted
          </p>
          <p className="mt-1 text-xl font-semibold text-charcoal">{stats.accepted}</p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Rejected
          </p>
          <p className="mt-1 text-xl font-semibold text-terracotta">{stats.rejected}</p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Superseded
          </p>
          <p className="mt-1 text-xl font-semibold text-muted">{stats.superseded}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-beige bg-surface p-4">
        <div className="grid flex-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search decisions or quotes..."
              aria-label="Search decisions"
              className="pl-9"
            />
          </div>

          {!fixedProjectId ? (
            <Select
              aria-label="Filter decisions by project"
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
            aria-label="Filter decisions by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | DecisionLifecycleStatus)
            }
          >
            <option value="all">All Lifecycle States</option>
            <option value="proposed">Proposed</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
            <option value="superseded">Superseded</option>
          </Select>
        </div>

        {canWrite ? (
          <div className="flex flex-wrap items-center gap-2">
            {meetings.length > 0 ? (
              <Select
                aria-label="Select meeting for decision extraction"
                value={extractMeetingId}
                onChange={(e) => setExtractMeetingId(e.target.value)}
                className="w-48"
              >
                <option value="">All Saved Requirements</option>
                {meetings.map((m) => (
                  <option key={m.id} value={m.id}>
                    Meeting: {m.title}
                  </option>
                ))}
              </Select>
            ) : null}
            <Button
              type="button"
              variant="outline"
              disabled={isExtracting}
              onClick={() => void handleExtract()}
            >
              <Sparkles className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {isExtracting ? 'Extracting...' : 'Extract with Gemini'}
            </Button>
            <Button type="button" onClick={() => setShowCreateForm((v) => !v)}>
              <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
              New Decision
            </Button>
          </div>
        ) : null}
      </div>

      {showCreateForm && canWrite ? (
        <Card className="border-beige bg-surface">
          <CardHeader>
            <CardTitle className="text-base">Record New Decision</CardTitle>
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
                <label className="text-xs font-medium text-charcoal">
                  Decision Title
                </label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Use Okta SAML for enterprise SSO"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-charcoal">Decided By</label>
                <Input
                  value={decidedByLabel}
                  onChange={(e) => setDecidedByLabel(e.target.value)}
                  placeholder="e.g. Sarah (Client VP)"
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-medium text-charcoal">Rationale</label>
                <Textarea
                  rows={3}
                  value={rationale}
                  onChange={(e) => setRationale(e.target.value)}
                  placeholder="Why was this decision made and what alternatives were ruled out?"
                  required
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-medium text-charcoal">
                  Verbatim Evidence Quote (optional)
                </label>
                <Textarea
                  rows={2}
                  value={evidenceQuote}
                  onChange={(e) => setEvidenceQuote(e.target.value)}
                  placeholder="Exact quote from meeting transcript or client email"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-charcoal">Speaker</label>
                <Input
                  value={speaker}
                  onChange={(e) => setSpeaker(e.target.value)}
                  placeholder="e.g. Sarah"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-charcoal">Timestamp</label>
                <Input
                  value={timestampLabel}
                  onChange={(e) => setTimestampLabel(e.target.value)}
                  placeholder="e.g. 00:14:22"
                />
              </div>
              <div className="flex justify-end gap-2 md:col-span-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowCreateForm(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isCreating}>
                  {isCreating ? 'Saving...' : 'Save Decision'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          icon={GitBranch}
          title="No decisions recorded yet"
          description="Record a decision manually or click Extract with Gemini to identify decisions backed by verbatim transcript evidence."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-2">
            {filtered.map((dec) => {
              const meta = DECISION_LIFECYCLE_META[dec.lifecycleStatus ?? 'proposed'];
              const isSelected = activeDecision?.id === dec.id;
              return (
                <button
                  key={dec.id}
                  type="button"
                  onClick={() => setSelectedId(dec.id)}
                  className={`w-full cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-charcoal bg-surface shadow-xs'
                      : 'border-beige bg-surface hover:border-olive/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    <span className="text-[11px] text-muted">
                      {formatDate(dec.decidedAt)}
                    </span>
                  </div>
                  <p className="mt-2 font-medium text-charcoal">{dec.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{dec.rationale}</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                    <span>
                      {dec.projectName ?? dec.decidedByLabel ?? 'Project decision'}
                    </span>
                    {dec.aiConfidence !== null ? (
                      <span>{formatConfidencePercent(dec.aiConfidence)}</span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-3">
            {activeDecision ? (
              <Card className="border-beige bg-surface">
                <CardHeader className="space-y-2 border-b border-beige/70">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge
                      tone={
                        DECISION_LIFECYCLE_META[
                          activeDecision.lifecycleStatus ?? 'proposed'
                        ].tone
                      }
                    >
                      {
                        DECISION_LIFECYCLE_META[
                          activeDecision.lifecycleStatus ?? 'proposed'
                        ].label
                      }
                    </Badge>
                    <span className="text-xs text-muted">
                      Decided {formatDate(activeDecision.decidedAt)}
                    </span>
                  </div>
                  <CardTitle className="text-lg text-charcoal">
                    {activeDecision.title}
                  </CardTitle>
                  {activeDecision.decidedByLabel ? (
                    <p className="text-xs text-muted">
                      Decision Owner / Stakeholder: {activeDecision.decidedByLabel}
                    </p>
                  ) : null}
                </CardHeader>

                <CardContent className="space-y-5 pt-5">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Rationale
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-charcoal">
                      {activeDecision.rationale}
                    </p>
                  </div>

                  {activeDecision.evidenceQuote ? (
                    <div className="rounded-lg border border-beige bg-ivory p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Source Evidence
                      </p>
                      <blockquote className="mt-1.5 text-xs italic leading-relaxed text-charcoal">
                        &ldquo;{activeDecision.evidenceQuote}&rdquo;
                      </blockquote>
                      {activeDecision.speaker || activeDecision.timestampLabel ? (
                        <p className="mt-1.5 text-[11px] text-muted">
                          {[activeDecision.speaker, activeDecision.timestampLabel]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      ) : null}
                    </div>
                  ) : null}

                  {canWrite ? (
                    <div className="space-y-3 rounded-lg border border-beige/80 bg-ivory/60 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Decision Lifecycle Action
                      </p>
                      <Input
                        value={reviewNotes}
                        onChange={(e) => setReviewNotes(e.target.value)}
                        placeholder="Optional review or superseding notes..."
                        aria-label="Decision review notes"
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={
                            isUpdating || activeDecision.lifecycleStatus === 'accepted'
                          }
                          onClick={() =>
                            void handleLifecycleChange(activeDecision.id, 'accepted')
                          }
                        >
                          <CheckCircle2
                            className="mr-1.5 h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Accept
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={
                            isUpdating || activeDecision.lifecycleStatus === 'rejected'
                          }
                          onClick={() =>
                            void handleLifecycleChange(activeDecision.id, 'rejected')
                          }
                        >
                          <XCircle className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                          Reject
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={
                            isUpdating || activeDecision.lifecycleStatus === 'superseded'
                          }
                          onClick={() =>
                            void handleLifecycleChange(activeDecision.id, 'superseded')
                          }
                        >
                          Mark Superseded
                        </Button>
                        {activeDecision.lifecycleStatus !== 'proposed' ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={isUpdating}
                            onClick={() =>
                              void handleLifecycleChange(activeDecision.id, 'proposed')
                            }
                          >
                            Reopen as Proposed
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                      <History className="h-3.5 w-3.5" aria-hidden="true" />
                      Immutable Decision History
                    </div>
                    {activeDecision.history && activeDecision.history.length > 0 ? (
                      <ul className="mt-2.5 space-y-2">
                        {activeDecision.history.map((h) => (
                          <li
                            key={h.id}
                            className="rounded-lg border border-beige/70 bg-surface px-3 py-2 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-medium capitalize text-charcoal">
                                {h.action} ({h.previousStatus ?? 'new'} → {h.newStatus})
                              </span>
                              <span className="text-[11px] text-muted">
                                {formatDate(h.createdAt)}
                              </span>
                            </div>
                            {h.notes ? (
                              <p className="mt-1 text-muted">{h.notes}</p>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-xs text-muted">
                        History entries appear here as the decision is reviewed.
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
