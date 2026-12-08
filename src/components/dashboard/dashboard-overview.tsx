import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckSquare,
  FolderKanban,
  GitBranch,
  GitCompare,
  ListChecks,
  MessagesSquare,
  PackageCheck,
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
import { StatCard } from '@/components/shared/stat-card';
import {
  ACTION_ITEM_STATUS_META,
  APPROVAL_STATUS_META,
  DECISION_LIFECYCLE_META,
  MEETING_STATUS_META,
  SCOPE_CHANGE_CLASSIFICATION_META,
} from '@/lib/constants/statuses';
import { formatDateShort } from '@/lib/utils/format';
import type {
  ActionItem,
  Decision,
  Deliverable,
  Meeting,
  RequirementDashboardStats,
  ScopeChange,
} from '@/types';

interface DashboardOverviewProps {
  totalProjects: number;
  activeProjects: number;
  totalMeetings: number;
  requirementStats: RequirementDashboardStats;
  pendingDecisionsCount: number;
  openScopeChangesCount: number;
  deliverablesProgressAvg: number;
  totalDeliverablesCount: number;
  outstandingActionItemsCount: number;
  recentDecisions: Decision[];
  recentScopeChanges: ScopeChange[];
  upcomingDeliverables: Deliverable[];
  recentMeetings: Meeting[];
  outstandingActions: ActionItem[];
}

export function DashboardOverview({
  totalProjects,
  activeProjects,
  totalMeetings,
  requirementStats,
  pendingDecisionsCount,
  openScopeChangesCount,
  deliverablesProgressAvg,
  totalDeliverablesCount,
  outstandingActionItemsCount,
  recentDecisions,
  recentScopeChanges,
  upcomingDeliverables,
  recentMeetings,
  outstandingActions,
}: DashboardOverviewProps) {
  return (
    <div className="space-y-6">
      {/* Clean 4-Metric Summary */}
      <section
        aria-label="Workspace summary"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <StatCard
          label="Active Projects"
          value={activeProjects}
          hint={`${totalProjects} total · ${totalMeetings} meeting(s)`}
          icon={FolderKanban}
          accent="lavender"
        />
        <StatCard
          label="Needs Review"
          value={requirementStats.pendingReview + pendingDecisionsCount}
          hint={`${requirementStats.pendingReview} requirements · ${pendingDecisionsCount} decisions`}
          icon={ListChecks}
          accent="sage"
        />
        <StatCard
          label="Open Scope Changes"
          value={openScopeChangesCount}
          hint={`${deliverablesProgressAvg}% avg deliverable progress (${totalDeliverablesCount})`}
          icon={GitCompare}
          accent="terracotta"
        />
        <StatCard
          label="Open Action Items"
          value={outstandingActionItemsCount}
          hint="Tasks waiting to be completed"
          icon={CheckSquare}
          accent="beige"
        />
      </section>

      {/* Focused 2-Column Workspace Overview */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Decisions & Scope Changes */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b-2 border-charcoal bg-ivory/60">
            <div>
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-deep-purple" aria-hidden="true" />
                Recent Decisions &amp; Scope Changes
              </CardTitle>
              <CardDescription>What was agreed and what changed.</CardDescription>
            </div>
            <Link href="/scope-changes">
              <Button variant="secondary" size="sm">
                Review Changes
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="divide-y-2 divide-dashed divide-charcoal/15 pt-2">
            {recentDecisions.length === 0 && recentScopeChanges.length === 0 ? (
              <p className="py-6 text-sm text-muted">
                No decisions or scope changes yet. Open a project to add your first
                meeting or decision.
              </p>
            ) : (
              <>
                {recentScopeChanges.slice(0, 3).map((sc) => {
                  const classMeta = SCOPE_CHANGE_CLASSIFICATION_META[sc.classification];
                  const reviewMeta = APPROVAL_STATUS_META[sc.reviewStatus];
                  return (
                    <div
                      key={sc.id}
                      className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-sm font-bold text-charcoal">
                          <AlertTriangle
                            className="h-3.5 w-3.5 shrink-0 text-terracotta"
                            aria-hidden="true"
                          />
                          {sc.title}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {sc.projectName ?? 'Project'} · Scope Change
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge tone={classMeta.tone}>{classMeta.label}</Badge>
                        <Badge tone={reviewMeta.tone}>{reviewMeta.label}</Badge>
                      </div>
                    </div>
                  );
                })}
                {recentDecisions.slice(0, 3).map((dec) => {
                  const meta = DECISION_LIFECYCLE_META[dec.lifecycleStatus ?? 'proposed'];
                  return (
                    <div
                      key={dec.id}
                      className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-charcoal">
                          {dec.title}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {dec.projectName ?? 'Project'} ·{' '}
                          {formatDateShort(dec.decidedAt)}
                        </p>
                      </div>
                      <Badge tone={meta.tone} className="shrink-0">
                        {meta.label}
                      </Badge>
                    </div>
                  );
                })}
              </>
            )}
          </CardContent>
        </Card>

        {/* Right: Upcoming Work & Recent Meetings */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b-2 border-charcoal bg-sage/30">
            <div>
              <CardTitle className="flex items-center gap-2">
                <MessagesSquare className="h-4 w-4 text-charcoal" aria-hidden="true" />
                Tasks, Deliverables &amp; Meetings
              </CardTitle>
              <CardDescription>Upcoming work across your projects.</CardDescription>
            </div>
            <Link href="/action-items">
              <Button variant="secondary" size="sm">
                View Tasks
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="divide-y-2 divide-dashed divide-charcoal/15 pt-2">
            {outstandingActions.length === 0 &&
            upcomingDeliverables.length === 0 &&
            recentMeetings.length === 0 ? (
              <p className="py-6 text-sm text-muted">
                No tasks or meetings yet. Add a meeting to get started.
              </p>
            ) : (
              <>
                {outstandingActions.slice(0, 2).map((item) => {
                  const statusMeta = ACTION_ITEM_STATUS_META[item.status];
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-charcoal">
                          {item.title}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {item.assigneeName ?? 'Unassigned'} · Due{' '}
                          {formatDateShort(item.dueDate)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                        {item.isOverdue ? <Badge tone="terracotta">Overdue</Badge> : null}
                      </div>
                    </div>
                  );
                })}
                {upcomingDeliverables.slice(0, 2).map((del) => (
                  <div
                    key={del.id}
                    className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 truncate text-sm font-bold text-charcoal">
                        <PackageCheck
                          className="h-3.5 w-3.5 shrink-0 text-olive"
                          aria-hidden="true"
                        />
                        {del.title}
                      </p>
                      <p className="truncate text-xs text-muted">
                        Deliverable · Due {formatDateShort(del.dueDate)}
                      </p>
                    </div>
                    <Badge tone="beige">{del.progressPercent ?? 0}% done</Badge>
                  </div>
                ))}
                {recentMeetings.slice(0, 2).map((m) => {
                  const meta = MEETING_STATUS_META[m.status];
                  return (
                    <Link
                      key={m.id}
                      href={`/projects/${m.projectId}/meetings/${m.id}`}
                      className="flex flex-col gap-1.5 py-3 hover:bg-lavender/15 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-charcoal">
                          {m.title}
                        </p>
                        <p className="truncate text-xs text-muted">
                          Meeting · {formatDateShort(m.meetingDate ?? m.heldAt)}
                        </p>
                      </div>
                      <Badge tone={meta.tone} className="shrink-0">
                        {meta.label}
                      </Badge>
                    </Link>
                  );
                })}
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
