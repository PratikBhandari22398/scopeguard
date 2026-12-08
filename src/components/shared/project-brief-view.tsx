'use client';

import * as React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  FileText,
  HelpCircle,
  Printer,
  RefreshCw,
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
  CLARIFICATION_STATUS_META,
  DELIVERABLE_STATUS_META,
  IMPACT_CERTAINTY_META,
} from '@/lib/constants/statuses';
import { formatDate } from '@/lib/utils/format';
import type { DynamicProjectBrief, Project } from '@/types';
import type { ClarificationStatus } from '@/types/database';

interface ProjectBriefViewProps {
  initialBrief: DynamicProjectBrief | null;
  projects: Project[];
  fixedProjectId?: string;
  canWrite: boolean;
  loadError?: string | null;
}

export function ProjectBriefView({
  initialBrief,
  projects,
  fixedProjectId,
  canWrite,
  loadError,
}: ProjectBriefViewProps) {
  const [selectedProjectId, setSelectedProjectId] = React.useState(
    fixedProjectId ?? initialBrief?.project.id ?? projects[0]?.id ?? '',
  );
  const [brief, setBrief] = React.useState<DynamicProjectBrief | null>(initialBrief);
  const [isLoading, setIsLoading] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [questionText, setQuestionText] = React.useState('');
  const [questionContext, setQuestionContext] = React.useState('');
  const [isAddingQuestion, setIsAddingQuestion] = React.useState(false);
  const [answerDrafts, setAnswerDrafts] = React.useState<Record<string, string>>({});

  const loadBrief = React.useCallback(async (pid: string) => {
    if (!pid) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/projects/${pid}/brief`, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.brief) {
        setBrief(json.brief);
      } else {
        setFeedback({
          type: 'error',
          message: json?.error?.message ?? 'Unable to generate project brief.',
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleProjectChange = (nextProjectId: string) => {
    setSelectedProjectId(nextProjectId);
    void loadBrief(nextProjectId);
  };

  const handleCreateClarification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId) return;
    setIsAddingQuestion(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/projects/${selectedProjectId}/clarifications`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          question: questionText,
          context: questionContext.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: 'error',
          message: json?.error?.message ?? 'Unable to add clarification question.',
        });
        return;
      }
      setQuestionText('');
      setQuestionContext('');
      setFeedback({ type: 'success', message: 'Clarification question added.' });
      await loadBrief(selectedProjectId);
    } finally {
      setIsAddingQuestion(false);
    }
  };

  const handleUpdateClarification = async (
    id: string,
    payload: { answer?: string; status?: ClarificationStatus },
  ) => {
    if (!selectedProjectId) return;
    const res = await fetch(`/api/projects/${selectedProjectId}/clarifications`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id, ...payload }),
    });
    if (res.ok) {
      await loadBrief(selectedProjectId);
    }
  };

  if (projects.length === 0 && !brief) {
    return (
      <EmptyState
        icon={FileText}
        title="No projects available"
        description="Create a project and extract requirements to generate a live dynamic project brief."
      />
    );
  }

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

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-beige bg-surface p-4 print:hidden">
        {!fixedProjectId ? (
          <Select
            aria-label="Select project for brief"
            value={selectedProjectId}
            onChange={(e) => handleProjectChange(e.target.value)}
            className="w-72"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.clientName})
              </option>
            ))}
          </Select>
        ) : (
          <p className="text-xs text-muted">
            Generated from live project records at{' '}
            {brief ? formatDate(brief.generatedAt) : 'now'}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoading || !selectedProjectId}
            onClick={() => void loadBrief(selectedProjectId)}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {isLoading ? 'Refreshing...' : 'Regenerate Brief'}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.print()}
          >
            <Printer className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Print / Export PDF
          </Button>
        </div>
      </div>

      {!brief ? (
        <div className="rounded-xl border border-beige bg-surface p-6 text-xs text-muted">
          Generating dynamic project brief...
        </div>
      ) : (
        <>
          <Card className="border-beige bg-surface">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-xl text-charcoal">
                  {brief.project.name} — Living Project Brief
                </CardTitle>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone="olive">{brief.project.clientName}</Badge>
                  {brief.executiveSummary.activeBaselineLabel ? (
                    <Badge tone="sage">
                      Baseline: {brief.executiveSummary.activeBaselineLabel}
                    </Badge>
                  ) : (
                    <Badge tone="beige">No Baseline Locked</Badge>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm leading-relaxed text-charcoal">
                {brief.executiveSummary.overview}
              </p>
              {brief.project.description ? (
                <p className="text-xs text-muted">{brief.project.description}</p>
              ) : null}

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <div className="rounded-lg border border-beige bg-ivory p-3">
                  <p className="text-[11px] uppercase text-muted">Requirements</p>
                  <p className="mt-1 text-lg font-semibold text-charcoal">
                    {brief.executiveSummary.totalRequirements}
                  </p>
                </div>
                <div className="rounded-lg border border-beige bg-ivory p-3">
                  <p className="text-[11px] uppercase text-muted">Client Approved</p>
                  <p className="mt-1 text-lg font-semibold text-olive">
                    {brief.executiveSummary.approvedRequirements}
                  </p>
                </div>
                <div className="rounded-lg border border-beige bg-ivory p-3">
                  <p className="text-[11px] uppercase text-muted">Open Scope Changes</p>
                  <p className="mt-1 text-lg font-semibold text-terracotta">
                    {brief.executiveSummary.openScopeChanges}
                  </p>
                </div>
                <div className="rounded-lg border border-beige bg-ivory p-3">
                  <p className="text-[11px] uppercase text-muted">Deliverables</p>
                  <p className="mt-1 text-lg font-semibold text-charcoal">
                    {brief.executiveSummary.deliverablesCompleted}/
                    {brief.executiveSummary.totalDeliverables}
                  </p>
                </div>
                <div className="rounded-lg border border-beige bg-ivory p-3">
                  <p className="text-[11px] uppercase text-muted">Open Actions</p>
                  <p className="mt-1 text-lg font-semibold text-charcoal">
                    {brief.executiveSummary.openActionItems}
                  </p>
                </div>
                <div className="rounded-lg border border-beige bg-ivory p-3">
                  <p className="text-[11px] uppercase text-muted">Clarifications</p>
                  <p className="mt-1 text-lg font-semibold text-terracotta">
                    {brief.executiveSummary.openClarifications}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-beige bg-surface">
              <CardHeader>
                <CardTitle className="text-base">
                  Key Objectives & Approved Scope
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {brief.objectives.length > 0 ? (
                  <ul className="space-y-1.5 text-xs text-charcoal">
                    {brief.objectives.map((obj) => (
                      <li key={obj} className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-olive"
                          aria-hidden="true"
                        />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted">
                    No high/critical requirements extracted yet.
                  </p>
                )}

                <div className="border-t border-beige/70 pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Requirements in Brief ({brief.approvedScope.requirements.length})
                  </p>
                  <div className="mt-2 max-h-64 space-y-2 overflow-y-auto pr-1">
                    {brief.approvedScope.requirements.map((req) => (
                      <div
                        key={req.id}
                        className="rounded-lg border border-beige/70 bg-ivory/60 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-olive">
                            {req.code}
                          </span>
                          <Badge
                            tone={APPROVAL_STATUS_META[req.clientApprovalStatus].tone}
                          >
                            Client: {APPROVAL_STATUS_META[req.clientApprovalStatus].label}
                          </Badge>
                        </div>
                        <p className="mt-1 font-medium text-charcoal">{req.title}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-beige bg-surface">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <AlertTriangle className="h-4 w-4 text-terracotta" aria-hidden="true" />
                  Risks, Contradictions & Dependencies
                </CardTitle>
              </CardHeader>
              <CardContent>
                {brief.risksAndDependencies.length === 0 ? (
                  <p className="text-xs text-muted">
                    No active contradictions, blocked deliverables, or overdue items.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {brief.risksAndDependencies.map((risk, idx) => (
                      <div
                        key={`${risk.source}-${idx}`}
                        className="rounded-lg border border-beige bg-ivory p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge tone={risk.severity === 'high' ? 'terracotta' : 'olive'}>
                            {risk.severity.toUpperCase()} ·{' '}
                            {risk.source.replace('_', ' ')}
                          </Badge>
                          <Badge tone={IMPACT_CERTAINTY_META[risk.certainty].tone}>
                            {IMPACT_CERTAINTY_META[risk.certainty].label}
                          </Badge>
                        </div>
                        <p className="mt-1.5 font-medium text-charcoal">{risk.title}</p>
                        <p className="mt-0.5 text-muted">{risk.detail}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="border-beige bg-surface">
              <CardHeader>
                <CardTitle className="text-base">
                  Deliverables ({brief.deliverables.length}) & Decisions (
                  {brief.decisions.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  {brief.deliverables.length === 0 ? (
                    <p className="text-xs text-muted">No deliverables defined yet.</p>
                  ) : (
                    brief.deliverables.map((del) => (
                      <div
                        key={del.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-beige/70 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-charcoal">{del.title}</span>
                        <Badge
                          tone={DELIVERABLE_STATUS_META[del.status ?? 'pending'].tone}
                        >
                          {DELIVERABLE_STATUS_META[del.status ?? 'pending'].label}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-beige/70 pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Key Decisions
                  </p>
                  <div className="mt-2 space-y-2">
                    {brief.decisions.length === 0 ? (
                      <p className="text-xs text-muted">No decisions recorded yet.</p>
                    ) : (
                      brief.decisions.slice(0, 6).map((dec) => (
                        <div
                          key={dec.id}
                          className="rounded-lg border border-beige/70 bg-ivory/60 px-3 py-2 text-xs"
                        >
                          <p className="font-medium text-charcoal">{dec.title}</p>
                          <p className="mt-0.5 text-muted">{dec.rationale}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-beige bg-surface">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <CalendarClock className="h-4 w-4 text-olive" aria-hidden="true" />
                  Timeline & Milestones
                </CardTitle>
              </CardHeader>
              <CardContent>
                {brief.timelineMilestones.length === 0 ? (
                  <p className="text-xs text-muted">
                    Add due dates to deliverables, action items, or the project target
                    date to populate the milestone timeline.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {brief.timelineMilestones.map((m, idx) => (
                      <li
                        key={`${m.kind}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg border border-beige/70 px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-medium text-charcoal">{m.title}</p>
                          <p className="text-[11px] text-muted">{formatDate(m.date)}</p>
                        </div>
                        <Badge tone="beige">{m.status}</Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="border-beige bg-surface">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <HelpCircle className="h-4 w-4 text-olive" aria-hidden="true" />
                Client Clarification Questions ({brief.clarifications.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {canWrite ? (
                <form
                  onSubmit={(e) => void handleCreateClarification(e)}
                  className="grid gap-3 rounded-lg border border-beige bg-ivory/70 p-3.5 md:grid-cols-2 print:hidden"
                >
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-medium text-charcoal">
                      New Clarification Question for Client
                    </label>
                    <Textarea
                      rows={2}
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      placeholder="e.g. Does the SSO rollout need Okta SCIM provisioning in Phase 1 or Phase 2?"
                      required
                    />
                  </div>
                  <Input
                    value={questionContext}
                    onChange={(e) => setQuestionContext(e.target.value)}
                    placeholder="Context / related requirement (optional)"
                  />
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" disabled={isAddingQuestion}>
                      {isAddingQuestion ? 'Adding...' : 'Add Clarification Question'}
                    </Button>
                  </div>
                </form>
              ) : null}

              {brief.clarifications.length === 0 ? (
                <p className="text-xs text-muted">
                  No open clarification questions recorded for this project.
                </p>
              ) : (
                <div className="space-y-3">
                  {brief.clarifications.map((q) => {
                    const meta = CLARIFICATION_STATUS_META[q.status];
                    return (
                      <div
                        key={q.id}
                        className="rounded-lg border border-beige p-3.5 text-xs space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge tone={meta.tone}>{meta.label}</Badge>
                          <span className="text-[11px] text-muted">
                            {formatDate(q.createdAt)}
                          </span>
                        </div>
                        <p className="font-medium text-charcoal">{q.question}</p>
                        {q.context ? (
                          <p className="text-muted">Context: {q.context}</p>
                        ) : null}
                        {q.answer ? (
                          <div className="rounded border border-olive/30 bg-sage/20 p-2.5 text-charcoal">
                            <span className="font-semibold">Client Answer: </span>
                            {q.answer}
                          </div>
                        ) : canWrite ? (
                          <div className="flex flex-wrap gap-2 pt-1 print:hidden">
                            <Input
                              value={answerDrafts[q.id] ?? ''}
                              onChange={(e) =>
                                setAnswerDrafts((prev) => ({
                                  ...prev,
                                  [q.id]: e.target.value,
                                }))
                              }
                              placeholder="Record client answer..."
                              className="h-8 flex-1 text-xs"
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                const ans = (answerDrafts[q.id] ?? '').trim();
                                if (!ans) return;
                                void handleUpdateClarification(q.id, {
                                  answer: ans,
                                  status: 'answered',
                                });
                              }}
                            >
                              Save Answer
                            </Button>
                            {q.status === 'open' ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  void handleUpdateClarification(q.id, {
                                    status: 'sent_to_client',
                                  })
                                }
                              >
                                Mark Sent
                              </Button>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
