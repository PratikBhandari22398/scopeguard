'use client';

import * as React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileSearch,
  FileText,
  GitBranch,
  HelpCircle,
  LayoutDashboard,
  Loader2,
  Quote,
  RefreshCw,
  Scale,
  ShieldAlert,
  Sparkles,
  XCircle,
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
import { formatDateTimeShort } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';
import type { MeetingIntelligenceData } from '@/services/meetings/meeting-intelligence.service';
import type { ActionItemStatus, ApprovalStatus, DecisionLifecycleStatus } from '@/types';

type TabKey =
  | 'overview'
  | 'summary'
  | 'requirements'
  | 'decisions'
  | 'actions'
  | 'evidence'
  | 'scope'
  | 'transcript';

interface MeetingIntelligenceDashboardProps {
  meetingId: string;
  projectId: string;
  transcriptReady: boolean;
  transcriptLength: number;
  canWrite: boolean;
  overviewSlot: React.ReactNode;
  transcriptSlot: React.ReactNode;
}

const REQ_STATUS_TONES: Record<string, 'olive' | 'terracotta' | 'lavender' | 'beige'> = {
  confirmed: 'olive',
  rejected: 'terracotta',
  unclear: 'lavender',
  extracted: 'beige',
};

const DECISION_TONES: Record<
  DecisionLifecycleStatus,
  'olive' | 'terracotta' | 'lavender' | 'beige'
> = {
  accepted: 'olive',
  rejected: 'terracotta',
  superseded: 'beige',
  proposed: 'lavender',
};

const ACTION_TONES: Record<
  ActionItemStatus,
  'olive' | 'terracotta' | 'lavender' | 'beige'
> = {
  completed: 'olive',
  blocked: 'terracotta',
  in_progress: 'lavender',
  open: 'beige',
};

const SCOPE_TONES: Record<ApprovalStatus, 'olive' | 'terracotta' | 'lavender' | 'beige'> =
  {
    approved: 'olive',
    rejected: 'terracotta',
    pending_review: 'lavender',
    draft: 'beige',
  };

export function MeetingIntelligenceDashboard({
  meetingId,
  projectId,
  transcriptReady,
  transcriptLength,
  canWrite,
  overviewSlot,
  transcriptSlot,
}: MeetingIntelligenceDashboardProps) {
  const [activeTab, setActiveTab] = React.useState<TabKey>('overview');
  const [data, setData] = React.useState<MeetingIntelligenceData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [busyKey, setBusyKey] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const hasTranscript = transcriptReady && transcriptLength >= 20;

  const fetchIntelligenceData = React.useCallback(async () => {
    const res = await fetch(`/api/meetings/${meetingId}/intelligence`, {
      cache: 'no-store',
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.error?.message ?? 'Failed to load meeting intelligence.');
    }
    return (json.intelligence ?? null) as MeetingIntelligenceData | null;
  }, [meetingId]);

  const loadIntelligence = React.useCallback(async () => {
    setLoading(true);
    try {
      const intelligence = await fetchIntelligenceData();
      setData(intelligence);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load meeting intelligence.',
      );
    } finally {
      setLoading(false);
    }
  }, [fetchIntelligenceData]);

  React.useEffect(() => {
    let active = true;
    void fetchIntelligenceData()
      .then((intelligence) => {
        if (active) {
          setData(intelligence);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load meeting intelligence.',
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [fetchIntelligenceData]);

  async function runAction(key: string, fn: () => Promise<string>) {
    setBusyKey(key);
    setError(null);
    setNotice(null);
    try {
      const message = await fn();
      setNotice(message);
      await loadIntelligence();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusyKey(null);
    }
  }

  async function postJson(url: string, body?: unknown) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.error?.message ?? 'Request failed.');
    }
    return json;
  }

  async function patchJson(url: string, body: unknown) {
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.error?.message ?? 'Update failed.');
    }
    return json;
  }

  const counts = {
    requirements: data?.requirements.length ?? 0,
    decisions: data?.decisions.length ?? 0,
    actions: data?.actionItems.length ?? 0,
    evidence: data?.evidence.length ?? 0,
    scope: data?.scopeChanges.length ?? 0,
  };

  const tabs: Array<{
    id: TabKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'summary', label: 'AI Summary', icon: Sparkles },
    {
      id: 'requirements',
      label: 'Requirements',
      icon: ClipboardList,
      count: counts.requirements,
    },
    { id: 'decisions', label: 'Decisions', icon: Scale, count: counts.decisions },
    { id: 'actions', label: 'Action Items', icon: CheckCircle2, count: counts.actions },
    { id: 'evidence', label: 'Evidence', icon: Quote, count: counts.evidence },
    { id: 'scope', label: 'Scope Changes', icon: GitBranch, count: counts.scope },
    { id: 'transcript', label: 'Original Transcript', icon: FileText },
  ];

  return (
    <div className="space-y-4">
      {/* Intelligence KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          {
            label: 'Requirements',
            value: counts.requirements,
            tab: 'requirements' as TabKey,
          },
          { label: 'Decisions', value: counts.decisions, tab: 'decisions' as TabKey },
          { label: 'Action Items', value: counts.actions, tab: 'actions' as TabKey },
          { label: 'Evidence Quotes', value: counts.evidence, tab: 'evidence' as TabKey },
          { label: 'Scope Changes', value: counts.scope, tab: 'scope' as TabKey },
        ].map((metric) => (
          <button
            key={metric.label}
            type="button"
            onClick={() => setActiveTab(metric.tab)}
            className="rounded-xl border-2 border-charcoal bg-surface p-3 text-left shadow-editorial-sm transition hover:-translate-y-0.5 hover:bg-lavender/20"
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              {metric.label}
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-charcoal">
              {loading ? '—' : metric.value}
            </p>
          </button>
        ))}
      </div>

      {/* Tab navigation */}
      <div
        role="tablist"
        aria-label="Meeting intelligence sections"
        className="flex flex-wrap gap-2 rounded-xl border-2 border-charcoal bg-ivory p-2"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition',
                active
                  ? 'border-2 border-charcoal bg-lavender text-charcoal shadow-editorial-sm'
                  : 'border border-transparent text-graphite hover:bg-surface',
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.count !== undefined ? (
                <span className="rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-bold text-charcoal">
                  {tab.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-terracotta/50 bg-terracotta/10 px-4 py-3 text-xs text-charcoal"
        >
          {error}
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="rounded-xl border border-olive/50 bg-olive/10 px-4 py-3 text-xs text-charcoal"
        >
          {notice}
        </div>
      ) : null}

      {/* Tab Panels */}
      {activeTab === 'overview' ? <div className="space-y-6">{overviewSlot}</div> : null}

      {activeTab === 'summary' ? (
        <div className="space-y-4">
          <Card>
            <CardHeader className="border-b border-beige">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base">AI Meeting Summary</CardTitle>
                  <CardDescription>
                    Executive synthesis of topics, outcomes, open questions, and risks.
                    Requires human review.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void loadIntelligence()}
                    disabled={loading}
                  >
                    <RefreshCw
                      className={cn('h-3.5 w-3.5', loading && 'animate-spin')}
                      aria-hidden="true"
                    />
                    Refresh
                  </Button>
                  {canWrite ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={!hasTranscript || busyKey === 'generate-summary'}
                      onClick={() =>
                        void runAction('generate-summary', async () => {
                          await postJson(`/api/meetings/${meetingId}/intelligence`);
                          return 'AI summary generated and saved.';
                        })
                      }
                    >
                      {busyKey === 'generate-summary' ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {data?.summary ? 'Regenerate Summary' : 'Generate AI Summary'}
                    </Button>
                  ) : null}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              {!hasTranscript ? (
                <p className="text-xs text-muted">
                  Upload or paste a transcript in the Overview tab before generating an AI
                  summary.
                </p>
              ) : data?.summary ? (
                <div className="rounded-xl border border-beige bg-canvas p-4 text-sm leading-relaxed text-charcoal whitespace-pre-line">
                  {data.summary}
                </div>
              ) : (
                <p className="text-xs text-muted">
                  No AI summary has been generated for this meeting yet. Click{' '}
                  <strong>Generate AI Summary</strong> to synthesize key points.
                </p>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-beige bg-surface p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-charcoal">
                    <HelpCircle className="h-3.5 w-3.5 text-amber" aria-hidden="true" />
                    Open Questions ({data?.openQuestions.length ?? 0})
                  </div>
                  {data?.openQuestions.length ? (
                    <ul className="mt-3 space-y-2 text-xs">
                      {data.openQuestions.map((q) => (
                        <li
                          key={q.id}
                          className="rounded-lg border border-beige bg-canvas p-2.5"
                        >
                          <p className="font-semibold text-charcoal">{q.title}</p>
                          <p className="mt-0.5 text-muted">{q.detail}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-muted">
                      No unresolved questions recorded from this meeting.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-beige bg-surface p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-charcoal">
                    <ShieldAlert
                      className="h-3.5 w-3.5 text-terracotta"
                      aria-hidden="true"
                    />
                    Risks &amp; Dependencies ({data?.risksAndDependencies.length ?? 0})
                  </div>
                  {data?.risksAndDependencies.length ? (
                    <ul className="mt-3 space-y-2 text-xs">
                      {data.risksAndDependencies.map((r) => (
                        <li
                          key={r.id}
                          className="rounded-lg border border-beige bg-canvas p-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-semibold text-charcoal">{r.title}</p>
                            <Badge
                              tone={r.severity === 'high' ? 'terracotta' : 'lavender'}
                            >
                              {r.severity}
                            </Badge>
                          </div>
                          <p className="mt-0.5 text-muted">{r.detail}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-muted">
                      No high-priority risks or scope dependencies flagged yet.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {activeTab === 'requirements' ? (
        <Card>
          <CardHeader className="border-b border-beige">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">
                  Extracted Requirements ({counts.requirements})
                </CardTitle>
                <CardDescription>
                  Review AI-extracted requirements before treating them as approved scope.
                </CardDescription>
              </div>
              {canWrite ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={!hasTranscript || busyKey === 'extract-reqs'}
                  onClick={() =>
                    void runAction('extract-reqs', async () => {
                      const json = await postJson(`/api/meetings/${meetingId}/analyze`);
                      return `Extracted ${json.requirementsCreated ?? 0} requirements.`;
                    })
                  }
                >
                  {busyKey === 'extract-reqs' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Extract Requirements
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            {!data?.requirements.length ? (
              <p className="text-xs text-muted">
                No requirements extracted from this meeting yet.
              </p>
            ) : (
              data.requirements.map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl border border-beige bg-canvas p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={REQ_STATUS_TONES[req.status] ?? 'beige'}>
                        {req.status}
                      </Badge>
                      <Badge tone="beige">{req.category.replace('_', ' ')}</Badge>
                      {req.code ? (
                        <span className="font-mono text-[11px] text-muted">
                          {req.code}
                        </span>
                      ) : null}
                    </div>
                    {req.aiConfidence !== null ? (
                      <span className="text-[11px] text-muted">
                        AI confidence: {Math.round(req.aiConfidence * 100)}% (advisory)
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm font-semibold text-charcoal">{req.title}</p>
                  {req.description ? (
                    <p className="text-xs text-graphite">{req.description}</p>
                  ) : null}
                  {req.evidence?.[0]?.quote ? (
                    <blockquote className="rounded-lg border-l-2 border-olive bg-surface px-3 py-2 text-xs italic text-muted">
                      &ldquo;{req.evidence[0].quote}&rdquo;
                    </blockquote>
                  ) : null}
                  {canWrite ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyKey === `req-${req.id}`}
                        onClick={() =>
                          void runAction(`req-${req.id}`, async () => {
                            await postJson(`/api/requirements/${req.id}/review`, {
                              action: 'confirm',
                            });
                            return 'Requirement confirmed.';
                          })
                        }
                      >
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-olive"
                          aria-hidden="true"
                        />
                        Confirm
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyKey === `req-${req.id}`}
                        onClick={() =>
                          void runAction(`req-${req.id}`, async () => {
                            await postJson(`/api/requirements/${req.id}/review`, {
                              action: 'mark_unclear',
                            });
                            return 'Requirement marked unclear.';
                          })
                        }
                      >
                        <HelpCircle
                          className="h-3.5 w-3.5 text-amber"
                          aria-hidden="true"
                        />
                        Needs Clarification
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyKey === `req-${req.id}`}
                        onClick={() =>
                          void runAction(`req-${req.id}`, async () => {
                            await postJson(`/api/requirements/${req.id}/review`, {
                              action: 'reject',
                            });
                            return 'Requirement rejected.';
                          })
                        }
                      >
                        <XCircle
                          className="h-3.5 w-3.5 text-terracotta"
                          aria-hidden="true"
                        />
                        Reject
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}

      {activeTab === 'decisions' ? (
        <Card>
          <CardHeader className="border-b border-beige">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">
                  Decisions ({counts.decisions})
                </CardTitle>
                <CardDescription>
                  Track client and team decisions extracted from this meeting with
                  append-only lifecycle reviews.
                </CardDescription>
              </div>
              {canWrite ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={!hasTranscript || busyKey === 'extract-decisions'}
                  onClick={() =>
                    void runAction('extract-decisions', async () => {
                      const json = await postJson(
                        `/api/projects/${projectId}/decisions/extract`,
                        { meetingId, includeRequirements: false },
                      );
                      return `Extracted ${json.decisionsCreated ?? 0} decisions.`;
                    })
                  }
                >
                  {busyKey === 'extract-decisions' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Extract Decisions
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            {!data?.decisions.length ? (
              <p className="text-xs text-muted">
                No decisions linked to this meeting yet.
              </p>
            ) : (
              data.decisions.map((dec) => {
                const lifecycle = dec.lifecycleStatus ?? 'proposed';
                return (
                  <div
                    key={dec.id}
                    className="rounded-xl border border-beige bg-canvas p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={DECISION_TONES[lifecycle] ?? 'beige'}>
                          {lifecycle}
                        </Badge>
                        {dec.decidedByLabel ? (
                          <span className="text-xs text-muted">
                            Owner: {dec.decidedByLabel}
                          </span>
                        ) : null}
                      </div>
                      {dec.aiConfidence != null ? (
                        <span className="text-[11px] text-muted">
                          AI confidence: {Math.round(dec.aiConfidence * 100)}%
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm font-semibold text-charcoal">{dec.title}</p>
                    {dec.rationale ? (
                      <p className="text-xs text-muted">Rationale: {dec.rationale}</p>
                    ) : null}
                    {dec.evidenceQuote ? (
                      <blockquote className="rounded-lg border-l-2 border-olive bg-surface px-3 py-2 text-xs italic text-muted">
                        &ldquo;{dec.evidenceQuote}&rdquo;
                      </blockquote>
                    ) : null}
                    {canWrite ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyKey === `dec-${dec.id}`}
                          onClick={() =>
                            void runAction(`dec-${dec.id}`, async () => {
                              await patchJson(`/api/decisions/${dec.id}`, {
                                lifecycleStatus: 'accepted',
                              });
                              return 'Decision accepted.';
                            })
                          }
                        >
                          Accept
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyKey === `dec-${dec.id}`}
                          onClick={() =>
                            void runAction(`dec-${dec.id}`, async () => {
                              await patchJson(`/api/decisions/${dec.id}`, {
                                lifecycleStatus: 'rejected',
                              });
                              return 'Decision rejected.';
                            })
                          }
                        >
                          Reject
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyKey === `dec-${dec.id}`}
                          onClick={() =>
                            void runAction(`dec-${dec.id}`, async () => {
                              await patchJson(`/api/decisions/${dec.id}`, {
                                lifecycleStatus: 'superseded',
                              });
                              return 'Decision marked superseded.';
                            })
                          }
                        >
                          Supersede
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      ) : null}

      {activeTab === 'actions' ? (
        <Card>
          <CardHeader className="border-b border-beige">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">
                  Action Items ({counts.actions})
                </CardTitle>
                <CardDescription>
                  Owners, due dates, and follow-up status extracted from this meeting.
                </CardDescription>
              </div>
              {canWrite ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={!hasTranscript || busyKey === 'extract-actions'}
                  onClick={() =>
                    void runAction('extract-actions', async () => {
                      const json = await postJson(
                        `/api/meetings/${meetingId}/extract-action-items`,
                      );
                      return `Extracted ${json.createdCount ?? 0} action items.`;
                    })
                  }
                >
                  {busyKey === 'extract-actions' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Extract Action Items
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            {!data?.actionItems.length ? (
              <p className="text-xs text-muted">
                No action items extracted from this meeting yet.
              </p>
            ) : (
              data.actionItems.map((item) => {
                const isOverdue = Boolean(item.isOverdue);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-beige bg-canvas p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={ACTION_TONES[item.status] ?? 'beige'}>
                          {item.status.replace('_', ' ')}
                        </Badge>
                        {isOverdue ? <Badge tone="terracotta">Overdue</Badge> : null}
                        {item.assigneeName ? (
                          <span className="text-xs text-muted">
                            Owner: {item.assigneeName}
                          </span>
                        ) : null}
                      </div>
                      {item.dueDate ? (
                        <span className="text-xs text-muted">
                          Due: {formatDateTimeShort(item.dueDate)}
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm font-semibold text-charcoal">{item.title}</p>
                    {item.description ? (
                      <p className="text-xs text-graphite">{item.description}</p>
                    ) : null}
                    {item.sourceQuote ? (
                      <blockquote className="rounded-lg border-l-2 border-olive bg-surface px-3 py-2 text-xs italic text-muted">
                        &ldquo;{item.sourceQuote}&rdquo;
                      </blockquote>
                    ) : null}
                    {canWrite ? (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {(['open', 'in_progress', 'blocked', 'completed'] as const).map(
                          (nextStatus) =>
                            item.status !== nextStatus ? (
                              <Button
                                key={nextStatus}
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={busyKey === `act-${item.id}`}
                                onClick={() =>
                                  void runAction(`act-${item.id}`, async () => {
                                    await patchJson(`/api/action-items/${item.id}`, {
                                      status: nextStatus,
                                    });
                                    return `Action item updated to ${nextStatus.replace('_', ' ')}.`;
                                  })
                                }
                              >
                                Mark {nextStatus.replace('_', ' ')}
                              </Button>
                            ) : null,
                        )}
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      ) : null}

      {activeTab === 'evidence' ? (
        <Card>
          <CardHeader className="border-b border-beige">
            <CardTitle className="text-base">
              Transcript Evidence ({counts.evidence})
            </CardTitle>
            <CardDescription>
              Verbatim quotes traced directly to the stored transcript. Unverified or
              fabricated quotes are never created.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-5">
            {!data?.evidence.length ? (
              <p className="text-xs text-muted">
                No verbatim evidence quotes linked yet. Run extraction on the meeting
                transcript to capture traceable quotes.
              </p>
            ) : (
              data.evidence.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-beige bg-canvas p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="beige">{ev.sourceKind.replace('_', ' ')}</Badge>
                      {ev.linkedCode ? (
                        <span className="font-mono text-[11px] text-muted">
                          {ev.linkedCode}
                        </span>
                      ) : null}
                      <span className="text-xs font-semibold text-charcoal">
                        {ev.linkedTitle}
                      </span>
                    </div>
                    <Badge tone="olive">{ev.verificationStatus}</Badge>
                  </div>
                  <blockquote className="rounded-lg border-l-2 border-charcoal bg-surface px-3 py-2 text-xs italic text-charcoal">
                    &ldquo;{ev.quote}&rdquo;
                  </blockquote>
                  {ev.speaker || ev.timestampLabel ? (
                    <p className="text-[11px] text-muted">
                      {ev.speaker ? `Speaker: ${ev.speaker}` : ''}{' '}
                      {ev.timestampLabel ? `· ${ev.timestampLabel}` : ''}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}

      {activeTab === 'scope' ? (
        <Card>
          <CardHeader className="border-b border-beige">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">
                  Scope Impact &amp; Changes ({counts.scope})
                </CardTitle>
                <CardDescription>
                  Compare meeting requests against the approved project baseline. AI flags
                  candidates — human approval is always required before changing scope.
                </CardDescription>
              </div>
              {canWrite ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={
                    !hasTranscript ||
                    !data?.hasActiveBaseline ||
                    busyKey === 'analyze-scope'
                  }
                  onClick={() =>
                    void runAction('analyze-scope', async () => {
                      const json = await postJson('/api/ai/analyze-scope', {
                        projectId,
                        meetingId,
                      });
                      return `Scope comparison complete (${json.detectedCount ?? 0} candidates found).`;
                    })
                  }
                >
                  {busyKey === 'analyze-scope' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileSearch className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Compare Against Approved Scope
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="space-y-4 pt-5">
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-beige bg-ivory p-3 text-xs">
              {data?.hasActiveBaseline ? (
                <>
                  <Badge tone="olive">Baseline Locked</Badge>
                  <span className="font-medium text-charcoal">
                    {data.activeBaselineLabel ?? 'Active Approved Scope'}
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 text-amber" aria-hidden="true" />
                  <span className="text-graphite">
                    No active approved scope baseline yet. Lock a baseline in the Project
                    Scope tab to compare meeting requests automatically.
                  </span>
                </>
              )}
            </div>

            {!data?.scopeChanges.length ? (
              <p className="text-xs text-muted">
                No scope change requests flagged for this meeting yet.
              </p>
            ) : (
              data.scopeChanges.map((sc) => (
                <div
                  key={sc.id}
                  className="rounded-xl border border-beige bg-canvas p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={SCOPE_TONES[sc.reviewStatus] ?? 'lavender'}>
                        {sc.reviewStatus.replace('_', ' ')}
                      </Badge>
                      <Badge tone="beige">{sc.classification.replace('_', ' ')}</Badge>
                    </div>
                    {sc.aiConfidence !== null ? (
                      <span className="text-[11px] text-muted">
                        AI confidence: {Math.round(sc.aiConfidence * 100)}% (not approval)
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm font-semibold text-charcoal">{sc.title}</p>
                  {sc.proposedScopeText ? (
                    <p className="text-xs text-graphite">{sc.proposedScopeText}</p>
                  ) : null}
                  {sc.impactSummary ? (
                    <p className="text-xs text-muted">Impact: {sc.impactSummary}</p>
                  ) : null}
                  {sc.evidenceQuotes?.[0]?.quote ? (
                    <blockquote className="rounded-lg border-l-2 border-terracotta bg-surface px-3 py-2 text-xs italic text-muted">
                      &ldquo;{sc.evidenceQuotes[0].quote}&rdquo;
                    </blockquote>
                  ) : null}
                  {canWrite ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyKey === `sc-${sc.id}`}
                        onClick={() =>
                          void runAction(`sc-${sc.id}`, async () => {
                            await postJson(`/api/scope-changes/${sc.id}/review`, {
                              reviewStatus: 'approved',
                            });
                            return 'Scope change approved.';
                          })
                        }
                      >
                        Approve Change
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyKey === `sc-${sc.id}`}
                        onClick={() =>
                          void runAction(`sc-${sc.id}`, async () => {
                            await postJson(`/api/scope-changes/${sc.id}/review`, {
                              reviewStatus: 'rejected',
                            });
                            return 'Scope change rejected.';
                          })
                        }
                      >
                        Reject Change
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}

      {activeTab === 'transcript' ? <div>{transcriptSlot}</div> : null}
    </div>
  );
}
