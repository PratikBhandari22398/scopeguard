'use client';

import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  GitCompare,
  Lock,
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
import {
  APPROVAL_STATUS_META,
  IMPACT_CERTAINTY_META,
  SCOPE_CHANGE_CLASSIFICATION_META,
} from '@/lib/constants/statuses';
import { formatConfidencePercent, formatDate } from '@/lib/utils/format';
import type { Meeting, Project, ScopeApproval, ScopeChange, ScopeVersion } from '@/types';
import type { ApprovalStatus, ScopeChangeClassification } from '@/types/database';

interface ScopeChangesViewProps {
  initialChanges: ScopeChange[];
  initialVersions?: ScopeVersion[];
  initialApprovals?: ScopeApproval[];
  projects: Project[];
  meetings?: Meeting[];
  fixedProjectId?: string;
  canWrite: boolean;
  loadError?: string | null;
}

export function ScopeChangesView({
  initialChanges,
  initialVersions = [],
  initialApprovals = [],
  projects,
  meetings = [],
  fixedProjectId,
  canWrite,
  loadError,
}: ScopeChangesViewProps) {
  const [changes, setChanges] = React.useState<ScopeChange[]>(initialChanges);
  const [versions, setVersions] = React.useState<ScopeVersion[]>(initialVersions);
  const [approvals, setApprovals] = React.useState<ScopeApproval[]>(initialApprovals);
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialChanges[0]?.id ?? null,
  );
  const [projectFilter, setProjectFilter] = React.useState(
    fixedProjectId ?? projects[0]?.id ?? '',
  );
  const [statusFilter, setStatusFilter] = React.useState<'all' | ApprovalStatus>('all');
  const [classFilter, setClassFilter] = React.useState<'all' | ScopeChangeClassification>(
    'all',
  );
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [baselineLabel, setBaselineLabel] = React.useState('v1.0 Approved Scope');
  const [baselineNotes, setBaselineNotes] = React.useState('');
  const [isLocking, setIsLocking] = React.useState(false);

  const [compareMeetingId, setCompareMeetingId] = React.useState('');
  const [proposedRequestText, setProposedRequestText] = React.useState('');
  const [isAnalyzing, setIsAnalyzing] = React.useState(false);

  const [reviewNotes, setReviewNotes] = React.useState('');
  const [isReviewing, setIsReviewing] = React.useState(false);

  const targetProjectId = fixedProjectId ?? projectFilter;

  const refreshProjectScope = React.useCallback(async (pid: string) => {
    if (!pid) return;
    const [changesRes, versionsRes] = await Promise.all([
      fetch(`/api/projects/${pid}/scope-changes?pageSize=100`, { cache: 'no-store' }),
      fetch(`/api/projects/${pid}/scope-versions`, { cache: 'no-store' }),
    ]);

    if (changesRes.ok) {
      const json = await changesRes.json().catch(() => ({}));
      if (Array.isArray(json.items)) {
        setChanges(json.items);
        setSelectedId((prev) =>
          json.items.some((c: ScopeChange) => c.id === prev)
            ? prev
            : (json.items[0]?.id ?? null),
        );
      }
    }
    if (versionsRes.ok) {
      const json = await versionsRes.json().catch(() => ({}));
      if (Array.isArray(json.versions)) setVersions(json.versions);
      if (Array.isArray(json.approvals)) setApprovals(json.approvals);
    }
  }, []);

  React.useEffect(() => {
    if (fixedProjectId || !targetProjectId) return;
    let cancelled = false;
    Promise.all([
      fetch(`/api/projects/${targetProjectId}/scope-changes?pageSize=100`, {
        cache: 'no-store',
      }),
      fetch(`/api/projects/${targetProjectId}/scope-versions`, { cache: 'no-store' }),
    ])
      .then(async ([changesRes, versionsRes]) => {
        if (cancelled) return;
        if (changesRes.ok) {
          const json = await changesRes.json().catch(() => ({}));
          if (Array.isArray(json.items)) {
            setChanges(json.items);
          }
        }
        if (versionsRes.ok) {
          const json = await versionsRes.json().catch(() => ({}));
          if (Array.isArray(json.versions)) setVersions(json.versions);
          if (Array.isArray(json.approvals)) setApprovals(json.approvals);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [fixedProjectId, targetProjectId]);

  const activeBaseline = React.useMemo(
    () => versions.find((v) => v.isBaseline) ?? versions[0] ?? null,
    [versions],
  );

  const filteredChanges = React.useMemo(() => {
    return changes.filter((c) => {
      if (fixedProjectId && c.projectId !== fixedProjectId) return false;
      if (!fixedProjectId && targetProjectId && c.projectId !== targetProjectId) {
        return false;
      }
      if (statusFilter !== 'all' && c.reviewStatus !== statusFilter) return false;
      if (classFilter !== 'all' && c.classification !== classFilter) return false;
      return true;
    });
  }, [changes, fixedProjectId, targetProjectId, statusFilter, classFilter]);

  const activeChange = React.useMemo(
    () => filteredChanges.find((c) => c.id === selectedId) ?? filteredChanges[0] ?? null,
    [filteredChanges, selectedId],
  );

  const handleLockBaseline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetProjectId) return;
    setIsLocking(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${targetProjectId}/scope-versions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          label: baselineLabel,
          approvalNotes: baselineNotes.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: json?.error?.message ?? 'Unable to lock scope baseline.',
        });
        return;
      }
      setBaselineNotes('');
      setFeedback({
        type: 'success',
        message: `Locked baseline v${json.version?.versionNumber ?? ''} (${json.version?.label ?? baselineLabel}).`,
      });
      await refreshProjectScope(targetProjectId);
    } finally {
      setIsLocking(false);
    }
  };

  const handleAnalyzeScope = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetProjectId) return;
    setIsAnalyzing(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/ai/analyze-scope', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          projectId: targetProjectId,
          meetingId: compareMeetingId || null,
          proposedRequestText: proposedRequestText.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: json?.error?.message ?? 'Scope comparison failed.',
        });
        return;
      }
      const count = Array.isArray(json.created) ? json.created.length : 0;
      setProposedRequestText('');
      setFeedback({
        type: 'success',
        message: `Detected ${count} scope change(s) against baseline via ${json.model ?? 'Gemini'}.`,
      });
      await refreshProjectScope(targetProjectId);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReviewChange = async (
    changeId: string,
    reviewStatus: 'approved' | 'rejected' | 'pending_review',
  ) => {
    setIsReviewing(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/scope-changes/${changeId}/review`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          reviewStatus,
          reviewNotes: reviewNotes.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: json?.error?.message ?? 'Failed to review scope change.',
        });
        return;
      }
      setReviewNotes('');
      setFeedback({
        type: 'success',
        message: `Scope change marked as ${APPROVAL_STATUS_META[reviewStatus].label}.`,
      });
      if (targetProjectId) {
        await refreshProjectScope(targetProjectId);
      }
    } finally {
      setIsReviewing(false);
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

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="border-beige bg-surface">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Lock className="h-4 w-4 text-olive" aria-hidden="true" />
                Scope Baseline Lock
              </CardTitle>
              {activeBaseline ? (
                <Badge tone="sage">
                  Active: v{activeBaseline.versionNumber} · {activeBaseline.label}
                </Badge>
              ) : (
                <Badge tone="terracotta">No Baseline Locked</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {!fixedProjectId && projects.length > 0 ? (
              <div className="space-y-1">
                <label className="text-xs font-medium text-charcoal">Project</label>
                <Select
                  value={targetProjectId}
                  onChange={(e) => setProjectFilter(e.target.value)}
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}

            {activeBaseline ? (
              <p className="text-xs text-muted">
                Locked on{' '}
                {formatDate(activeBaseline.lockedAt ?? activeBaseline.createdAt)}.{' '}
                {versions.length} version(s) & {approvals.length} immutable approval
                record(s) stored.
              </p>
            ) : (
              <p className="text-xs text-muted">
                Lock an immutable baseline snapshot of your current requirements, accepted
                decisions, and deliverables before running scope comparisons.
              </p>
            )}

            {canWrite && targetProjectId ? (
              <form
                onSubmit={(e) => void handleLockBaseline(e)}
                className="grid gap-2.5 sm:grid-cols-2"
              >
                <Input
                  value={baselineLabel}
                  onChange={(e) => setBaselineLabel(e.target.value)}
                  placeholder="Baseline label (e.g. v1.0 SOW)"
                  required
                />
                <Input
                  value={baselineNotes}
                  onChange={(e) => setBaselineNotes(e.target.value)}
                  placeholder="Approval notes (optional)"
                />
                <div className="sm:col-span-2">
                  <Button type="submit" size="sm" disabled={isLocking}>
                    <Lock className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                    {isLocking ? 'Locking Baseline...' : 'Lock New Scope Baseline'}
                  </Button>
                </div>
              </form>
            ) : null}
          </CardContent>
        </Card>

        <Card className="border-beige bg-surface">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-olive" aria-hidden="true" />
              Compare Incoming Scope Against Baseline
            </CardTitle>
          </CardHeader>
          <CardContent>
            {canWrite && targetProjectId ? (
              <form onSubmit={(e) => void handleAnalyzeScope(e)} className="space-y-2.5">
                {meetings.length > 0 ? (
                  <Select
                    aria-label="Optional meeting transcript to compare"
                    value={compareMeetingId}
                    onChange={(e) => setCompareMeetingId(e.target.value)}
                  >
                    <option value="">
                      Compare unbaselined requirements / request text
                    </option>
                    {meetings.map((m) => (
                      <option key={m.id} value={m.id}>
                        Include Meeting: {m.title}
                      </option>
                    ))}
                  </Select>
                ) : null}
                <Textarea
                  rows={3}
                  value={proposedRequestText}
                  onChange={(e) => setProposedRequestText(e.target.value)}
                  placeholder="Paste new client request, change email, or scope addition to compare against the locked baseline..."
                />
                <Button type="submit" size="sm" disabled={isAnalyzing || !activeBaseline}>
                  <GitCompare className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  {isAnalyzing ? 'Analyzing Scope Delta...' : 'Analyze Scope Changes'}
                </Button>
              </form>
            ) : (
              <p className="text-xs text-muted">
                Write access and an active project are required to run scope comparison.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-3 rounded-xl border border-beige bg-surface p-4 sm:grid-cols-2">
        <Select
          aria-label="Filter scope changes by classification"
          value={classFilter}
          onChange={(e) =>
            setClassFilter(e.target.value as 'all' | ScopeChangeClassification)
          }
        >
          <option value="all">All Classifications</option>
          <option value="added">Added Scope</option>
          <option value="modified">Modified</option>
          <option value="removed">Removed</option>
          <option value="clarification">Clarification</option>
          <option value="contradiction">Contradiction</option>
        </Select>
        <Select
          aria-label="Filter scope changes by review status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ApprovalStatus)}
        >
          <option value="all">All Review States</option>
          <option value="pending_review">Pending Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </Select>
      </div>

      {filteredChanges.length === 0 ? (
        <EmptyState
          icon={GitCompare}
          title="No scope changes detected yet"
          description="Lock a scope baseline and run Analyze Scope Changes to detect additions, modifications, removals, and contradictions."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-2">
            {filteredChanges.map((sc) => {
              const classMeta = SCOPE_CHANGE_CLASSIFICATION_META[sc.classification];
              const reviewMeta = APPROVAL_STATUS_META[sc.reviewStatus];
              const isSelected = activeChange?.id === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setSelectedId(sc.id)}
                  className={`w-full cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-charcoal bg-surface shadow-xs'
                      : 'border-beige bg-surface hover:border-olive/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone={classMeta.tone}>{classMeta.label}</Badge>
                    <Badge tone={reviewMeta.tone}>{reviewMeta.label}</Badge>
                  </div>
                  <p className="mt-2 font-medium text-charcoal">{sc.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">
                    {sc.explanation ?? sc.proposedScopeText}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                    <span>
                      Certainty:{' '}
                      {IMPACT_CERTAINTY_META[sc.impactCertainty ?? 'unknown'].label}
                    </span>
                    {sc.aiConfidence !== null ? (
                      <span>{formatConfidencePercent(sc.aiConfidence)}</span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-3">
            {activeChange ? (
              <Card className="border-beige bg-surface">
                <CardHeader className="space-y-2 border-b border-beige/70">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge
                        tone={
                          SCOPE_CHANGE_CLASSIFICATION_META[activeChange.classification]
                            .tone
                        }
                      >
                        {
                          SCOPE_CHANGE_CLASSIFICATION_META[activeChange.classification]
                            .label
                        }
                      </Badge>
                      <Badge tone={APPROVAL_STATUS_META[activeChange.reviewStatus].tone}>
                        {APPROVAL_STATUS_META[activeChange.reviewStatus].label}
                      </Badge>
                      <Badge
                        tone={
                          IMPACT_CERTAINTY_META[activeChange.impactCertainty ?? 'unknown']
                            .tone
                        }
                      >
                        Impact:{' '}
                        {
                          IMPACT_CERTAINTY_META[activeChange.impactCertainty ?? 'unknown']
                            .label
                        }
                      </Badge>
                    </div>
                    <span className="text-xs text-muted">
                      {formatDate(activeChange.createdAt)}
                    </span>
                  </div>
                  <CardTitle className="text-lg text-charcoal">
                    {activeChange.title}
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-5 pt-5">
                  {activeChange.contradictionDetails ? (
                    <div className="rounded-lg border border-terracotta/50 bg-terracotta/10 p-3.5 text-xs text-charcoal">
                      <p className="flex items-center gap-1.5 font-semibold text-terracotta">
                        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        Contradiction / Conflict Detected
                      </p>
                      <p className="mt-1">{activeChange.contradictionDetails}</p>
                    </div>
                  ) : null}

                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-lg border border-beige bg-ivory p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Baseline Scope
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-charcoal">
                        {activeChange.originalScopeText ?? 'Not in locked baseline'}
                      </p>
                    </div>
                    <div className="rounded-lg border border-olive/40 bg-sage/15 p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Proposed Scope
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-charcoal">
                        {activeChange.proposedScopeText}
                      </p>
                    </div>
                  </div>

                  {activeChange.explanation ? (
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Why This Is a Scope Change
                      </h4>
                      <p className="mt-1 text-sm text-charcoal">
                        {activeChange.explanation}
                      </p>
                    </div>
                  ) : null}

                  <div className="rounded-lg border border-beige bg-surface p-3.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Impact Assessment
                    </h4>
                    {activeChange.impactSummary ? (
                      <p className="mt-1.5 text-xs text-charcoal">
                        {activeChange.impactSummary}
                      </p>
                    ) : null}
                    <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                      <div>
                        <span className="font-medium text-muted">Effort: </span>
                        <span className="text-charcoal">
                          {activeChange.effortImpact ?? 'Unknown'}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-muted">Timeline: </span>
                        <span className="text-charcoal">
                          {activeChange.timelineImpact ?? 'Unknown'}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-muted">Cost: </span>
                        <span className="text-charcoal">
                          {activeChange.costImpact ?? 'Unknown'}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-muted">Dependencies: </span>
                        <span className="text-charcoal">
                          {activeChange.dependencyImpact ?? 'None identified'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {(activeChange.evidenceQuotes ?? []).length > 0 ? (
                    <div className="space-y-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Source Evidence
                      </h4>
                      {(activeChange.evidenceQuotes ?? []).map((ev, idx) => (
                        <div
                          key={`${activeChange.id}-ev-${idx}`}
                          className="rounded-lg border border-beige bg-ivory p-3 text-xs"
                        >
                          <blockquote className="italic text-charcoal">
                            &ldquo;{ev.quote}&rdquo;
                          </blockquote>
                          {ev.speaker || ev.timestamp ? (
                            <p className="mt-1 text-[11px] text-muted">
                              {[ev.speaker, ev.timestamp].filter(Boolean).join(' · ')}
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {canWrite ? (
                    <div className="space-y-3 rounded-lg border border-beige/80 bg-ivory/60 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                        Scope Change Decision (Updates Requirement & Approval Log)
                      </p>
                      <Input
                        value={reviewNotes}
                        onChange={(e) => setReviewNotes(e.target.value)}
                        placeholder="Decision rationale or client clarification notes..."
                        aria-label="Scope change review notes"
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={isReviewing}
                          onClick={() =>
                            void handleReviewChange(activeChange.id, 'approved')
                          }
                        >
                          <CheckCircle2
                            className="mr-1.5 h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          Accept Scope Change
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isReviewing}
                          onClick={() =>
                            void handleReviewChange(activeChange.id, 'rejected')
                          }
                        >
                          <XCircle className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                          Reject Change
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isReviewing}
                          onClick={() =>
                            void handleReviewChange(activeChange.id, 'pending_review')
                          }
                        >
                          Request Clarification
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
