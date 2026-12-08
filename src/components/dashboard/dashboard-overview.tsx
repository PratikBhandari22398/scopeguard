import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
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
  DELIVERABLE_STATUS_META,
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
      {/* Primary Editorial Metrics Strip */}
      <section
        aria-label="Workspace requirement and scope intelligence metrics"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
      >
        <StatCard
          label="Active Projects"
          value={activeProjects}
          hint={`${totalProjects} total in workspace`}
          icon={FolderKanban}
          accent="lavender"
        />
        <StatCard
          label="Requirements"
          value={requirementStats.total}
          hint={`${requirementStats.confirmed} confirmed · ${requirementStats.pendingReview} pending`}
          icon={ListChecks}
          accent="sage"
        />
        <StatCard
          label="Pending Decisions"
          value={pendingDecisionsCount}
          hint="Proposed decisions awaiting review"
          icon={GitBranch}
          accent="olive"
        />
        <StatCard
          label="Open Scope Changes"
          value={openScopeChangesCount}
          hint="Pending review vs baseline"
          icon={GitCompare}
          accent="terracotta"
        />
        <StatCard
          label="Deliverables"
          value={`${deliverablesProgressAvg}%`}
          hint={`${totalDeliverablesCount} tracked deliverable(s)`}
          icon={PackageCheck}
          accent="beige"
        />
        <StatCard
          label="Open Actions"
          value={outstandingActionItemsCount}
          hint={`${totalMeetings} meeting(s) ingested`}
          icon={CheckSquare}
          accent="lavender"
        />
      </section>

      {/* Varied Editorial Activity Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Recent Decisions */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b-2 border-charcoal bg-ivory/60">
            <div>
              <CardTitle className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-deep-purple" aria-hidden="true" />
                Recent Decisions
              </CardTitle>
              <CardDescription>
                Latest project agreements & review states.
              </CardDescription>
            </div>
            <Link href="/decisions">
              <Button variant="secondary" size="sm">
                View All
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="divide-y-2 divide-dashed divide-charcoal/15 pt-2">
            {recentDecisions.length === 0 ? (
              <p className="py-6 text-xs text-muted">
                No decisions recorded yet. Open a project&apos;s Decisions tab to add or
                extract decisions.
              </p>
            ) : (
              recentDecisions.map((dec) => {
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
                        {dec.projectName ?? 'Project'} · {formatDateShort(dec.decidedAt)}
                      </p>
                    </div>
                    <Badge tone={meta.tone} className="shrink-0">
                      {meta.label}
                    </Badge>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Scope Change Alerts */}
        <Card className="lg:col-span-6">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b-2 border-charcoal bg-terracotta/10">
            <div>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-terracotta" aria-hidden="true" />
                Scope Change Alerts
              </CardTitle>
              <CardDescription>
                Incoming scope deltas compared against locked baselines.
              </CardDescription>
            </div>
            <Link href="/scope-changes">
              <Button variant="secondary" size="sm">
                Review
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="divide-y-2 divide-dashed divide-charcoal/15 pt-2">
            {recentScopeChanges.length === 0 ? (
              <p className="py-6 text-xs text-muted">
                No scope changes flagged yet. Lock a baseline and compare incoming
                requests in Scope Changes.
              </p>
            ) : (
              recentScopeChanges.map((sc) => {
                const classMeta = SCOPE_CHANGE_CLASSIFICATION_META[sc.classification];
                const reviewMeta = APPROVAL_STATUS_META[sc.reviewStatus];
                return (
                  <div
                    key={sc.id}
                    className="flex flex-col gap-1.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-charcoal">
                        {sc.title}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {sc.projectName ?? 'Project'} ·{' '}
                        {sc.impactSummary ?? sc.proposedScopeText}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Badge tone={classMeta.tone}>{classMeta.label}</Badge>
                      <Badge tone={reviewMeta.tone}>{reviewMeta.label}</Badge>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Upcoming Deliverables */}
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b-2 border-charcoal bg-sage/35">
            <div>
              <CardTitle className="flex items-center gap-2">
                <PackageCheck className="h-4 w-4 text-charcoal" aria-hidden="true" />
                Upcoming Deliverables
              </CardTitle>
            </div>
            <Link href="/deliverables">
              <Button variant="ghost" size="sm">
                All
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {upcomingDeliverables.length === 0 ? (
              <p className="text-xs text-muted">No deliverables scheduled yet.</p>
            ) : (
              upcomingDeliverables.map((del) => {
                const meta = DELIVERABLE_STATUS_META[del.status ?? 'pending'];
                return (
                  <div
                    key={del.id}
                    className="rounded-lg border-2 border-charcoal bg-canvas p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <span className="font-mono text-[11px] font-bold text-charcoal">
                        {del.progressPercent ?? 0}%
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-xs font-bold text-charcoal">
                      {del.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      Due: {formatDateShort(del.dueDate)}
                    </p>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Outstanding Action Items */}
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b-2 border-charcoal bg-lavender/40">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-charcoal" aria-hidden="true" />
                Action Items Queue
              </CardTitle>
            </div>
            <Link href="/action-items">
              <Button variant="ghost" size="sm">
                All
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {outstandingActions.length === 0 ? (
              <p className="text-xs text-muted">No open action items.</p>
            ) : (
              outstandingActions.map((item) => {
                const statusMeta = ACTION_ITEM_STATUS_META[item.status];
                return (
                  <div
                    key={item.id}
                    className="rounded-lg border-2 border-charcoal bg-canvas p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      {item.isOverdue ? <Badge tone="terracotta">Overdue</Badge> : null}
                    </div>
                    <p className="mt-1.5 truncate text-xs font-bold text-charcoal">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {item.assigneeName ?? 'Unassigned'} · Due{' '}
                      {formatDateShort(item.dueDate)}
                    </p>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Recent Meeting Activity */}
        <Card className="lg:col-span-4">
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b-2 border-charcoal bg-ivory/70">
            <div>
              <CardTitle className="flex items-center gap-2">
                <MessagesSquare className="h-4 w-4 text-charcoal" aria-hidden="true" />
                Recent Meetings
              </CardTitle>
            </div>
            <Link href="/meetings">
              <Button variant="ghost" size="sm">
                All
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {recentMeetings.length === 0 ? (
              <p className="text-xs text-muted">No meetings ingested yet.</p>
            ) : (
              recentMeetings.map((m) => {
                const meta = MEETING_STATUS_META[m.status];
                return (
                  <Link
                    key={m.id}
                    href={`/projects/${m.projectId}/meetings/${m.id}`}
                    className="block rounded-lg border-2 border-charcoal bg-canvas p-3 transition-colors hover:bg-lavender/25"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <span className="font-mono text-[11px] text-muted">
                        {formatDateShort(m.meetingDate ?? m.heldAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-xs font-bold text-charcoal">
                      {m.title}
                    </p>
                  </Link>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Requirement Review Breakdown Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-charcoal bg-surface px-5 py-4 shadow-editorial-sm">
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-charcoal">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-olive" aria-hidden="true" />
            {requirementStats.confirmed} Confirmed
          </span>
          <span>{requirementStats.pendingReview} Pending Review</span>
          <span>{requirementStats.unclear} Unclear</span>
          <span className="text-terracotta">
            {requirementStats.contradictory} Contradictory
          </span>
        </div>
        <Link href="/requirements">
          <Button variant="accent" size="sm">
            Open Requirements Registry
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
