import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, FolderKanban, FolderPlus } from 'lucide-react';
import { DashboardOverview } from '@/components/dashboard/dashboard-overview';
import { PageHeader } from '@/components/layout/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getServerAuthContext } from '@/lib/auth/session';
import { PROJECT_STATUS_META } from '@/lib/constants/statuses';
import { formatDateShort } from '@/lib/utils/format';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import { SupabaseRequirementRepository } from '@/repositories/requirements/requirement.repository';
import { ActionItemService } from '@/services/action-items/action-item.service';
import { DecisionService } from '@/services/decisions/decision.service';
import { DeliverableService } from '@/services/deliverables/deliverable.service';
import { MeetingService } from '@/services/meetings/meeting.service';
import { ProjectService } from '@/services/projects/project.service';
import { RequirementService } from '@/services/requirements/requirement.service';
import { ScopeService } from '@/services/scope/scope.service';
import type {
  ActionItem,
  Decision,
  Deliverable,
  Meeting,
  Project,
  RequirementDashboardStats,
  ScopeChange,
} from '@/types';

export const metadata: Metadata = {
  title: 'Dashboard',
};

export const dynamic = 'force-dynamic';

const EMPTY_STATS: RequirementDashboardStats = {
  total: 0,
  pendingReview: 0,
  confirmed: 0,
  rejected: 0,
  unclear: 0,
  contradictory: 0,
};

export default async function DashboardPage() {
  const auth = await getServerAuthContext();
  let orgProjects: Project[] = [];
  let orgProjectTotal = 0;
  let activeProjectsCount = 0;
  let totalMeetings = 0;
  let requirementStats: RequirementDashboardStats = EMPTY_STATS;
  let pendingDecisionsCount = 0;
  let openScopeChangesCount = 0;
  let deliverablesProgressAvg = 0;
  let totalDeliverablesCount = 0;
  let outstandingActionItemsCount = 0;
  let recentDecisions: Decision[] = [];
  let recentScopeChanges: ScopeChange[] = [];
  let upcomingDeliverables: Deliverable[] = [];
  let recentMeetings: Meeting[] = [];
  let outstandingActions: ActionItem[] = [];

  if (auth.configured && auth.user && auth.activeOrganization) {
    const actor = {
      userId: auth.user.id,
      organizationId: auth.activeOrganization.organizationId,
      organizationRole: auth.activeOrganization.role,
    };

    const projectService = new ProjectService(new SupabaseProjectRepository());
    const meetingService = new MeetingService(new SupabaseMeetingRepository());
    const requirementService = new RequirementService(
      new SupabaseRequirementRepository(),
    );
    const decisionService = new DecisionService();
    const scopeService = new ScopeService();
    const deliverableService = new DeliverableService();
    const actionItemService = new ActionItemService();

    const [
      projRes,
      meetingsRes,
      statsRes,
      decisionsRes,
      scopeChangesRes,
      deliverablesRes,
      actionItemsRes,
    ] = await Promise.all([
      projectService
        .listProjects(auth.activeOrganization.organizationId, {
          page: 1,
          pageSize: 50,
          sortBy: 'updated_at',
        })
        .catch(() => null),
      meetingService
        .listOrganizationMeetings(actor, { page: 1, pageSize: 4 })
        .catch(() => null),
      requirementService
        .getOrganizationDashboardStats(auth.activeOrganization.organizationId)
        .catch(() => EMPTY_STATS),
      decisionService.listDecisions(actor, { page: 1, pageSize: 5 }).catch(() => null),
      scopeService.listScopeChanges(actor, { page: 1, pageSize: 10 }).catch(() => null),
      deliverableService
        .listDeliverables(actor, { page: 1, pageSize: 50 })
        .catch(() => null),
      actionItemService
        .listActionItems(actor, { page: 1, pageSize: 50 })
        .catch(() => null),
    ]);

    if (projRes) {
      orgProjects = projRes.items.slice(0, 5);
      orgProjectTotal = projRes.total;
      activeProjectsCount = projRes.items.filter((p) => p.status === 'active').length;
    }
    if (meetingsRes) {
      totalMeetings = meetingsRes.total;
      recentMeetings = meetingsRes.items.slice(0, 4);
    }
    requirementStats = statsRes;

    if (decisionsRes) {
      pendingDecisionsCount = decisionsRes.stats.proposed;
      recentDecisions = decisionsRes.items.slice(0, 4);
    }
    if (scopeChangesRes) {
      openScopeChangesCount = scopeChangesRes.items.filter(
        (c) => c.reviewStatus === 'pending_review',
      ).length;
      recentScopeChanges = scopeChangesRes.items.slice(0, 4);
    }
    if (deliverablesRes) {
      totalDeliverablesCount = deliverablesRes.total;
      upcomingDeliverables = deliverablesRes.items.slice(0, 3);
      if (deliverablesRes.items.length > 0) {
        const sum = deliverablesRes.items.reduce(
          (acc, d) => acc + (d.progressPercent ?? 0),
          0,
        );
        deliverablesProgressAvg = Math.round(sum / deliverablesRes.items.length);
      }
    }
    if (actionItemsRes) {
      const openItems = actionItemsRes.items.filter((a) => a.status !== 'completed');
      outstandingActionItemsCount = openItems.length;
      outstandingActions = openItems.slice(0, 3);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome${auth.user?.fullName ? `, ${auth.user.fullName}` : ''}`}
        description={`Here is what is happening in ${auth.activeOrganization?.name ?? 'your workspace'}.`}
        actions={
          auth.activeOrganization?.role !== 'viewer' ? (
            <Link href="/projects">
              <Button>
                <FolderPlus className="h-4 w-4" aria-hidden="true" />
                Create Project
              </Button>
            </Link>
          ) : undefined
        }
      />

      <DashboardOverview
        totalProjects={orgProjectTotal}
        activeProjects={activeProjectsCount}
        totalMeetings={totalMeetings}
        requirementStats={requirementStats}
        pendingDecisionsCount={pendingDecisionsCount}
        openScopeChangesCount={openScopeChangesCount}
        deliverablesProgressAvg={deliverablesProgressAvg}
        totalDeliverablesCount={totalDeliverablesCount}
        outstandingActionItemsCount={outstandingActionItemsCount}
        recentDecisions={recentDecisions}
        recentScopeChanges={recentScopeChanges}
        upcomingDeliverables={upcomingDeliverables}
        recentMeetings={recentMeetings}
        outstandingActions={outstandingActions}
      />

      {orgProjectTotal === 0 ? (
        <EmptyState
          icon={FolderPlus}
          title={`No projects in ${auth.activeOrganization?.name ?? 'your organization'} yet`}
          description="Create your first project workspace to ingest meeting transcripts and run Gemini requirement, decision, and scope intelligence."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/projects">
                <Button>Go to Projects &amp; Create</Button>
              </Link>
              {auth.activeOrganization?.role !== 'viewer' ? (
                <Link href="/settings/team">
                  <Button variant="secondary">Invite Teammate</Button>
                </Link>
              ) : null}
            </div>
          }
        />
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b-2 border-charcoal bg-ivory/60">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-deep-purple" aria-hidden="true" />
                Your Organization Projects ({orgProjectTotal})
              </CardTitle>
              <CardDescription>
                Live projects persisted in Supabase for {auth.activeOrganization?.name}.
              </CardDescription>
            </div>
            <Link href="/projects">
              <Button variant="secondary" size="sm">
                Manage Projects
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="divide-y-2 divide-dashed divide-charcoal/15 pt-2">
            {orgProjects.map((project) => {
              const meta = PROJECT_STATUS_META[project.status];
              return (
                <div
                  key={project.id}
                  className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/projects/${project.id}`}
                        className="font-bold text-charcoal hover:text-deep-purple hover:underline underline-offset-4"
                      >
                        {project.name}
                      </Link>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>
                    <p className="text-xs text-muted">
                      Client: {project.clientName} · Deadline:{' '}
                      {formatDateShort(project.expectedDeadline)}
                    </p>
                  </div>
                  <Link
                    href={`/projects/${project.id}`}
                    className={
                      'inline-flex items-center gap-1 text-xs font-bold text-charcoal hover:text-deep-purple'
                    }
                  >
                    Open workspace
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
