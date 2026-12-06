import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, FolderKanban, FolderPlus } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { DashboardOverview } from '@/components/dashboard/dashboard-overview';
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
import { PROJECT_STATUS_META } from '@/lib/constants/statuses';
import { getServerAuthContext } from '@/lib/auth/session';
import { formatDateShort } from '@/lib/utils/format';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import { SupabaseRequirementRepository } from '@/repositories/requirements/requirement.repository';
import { MeetingService } from '@/services/meetings/meeting.service';
import { ProjectService } from '@/services/projects/project.service';
import { RequirementService } from '@/services/requirements/requirement.service';
import type { Project, RequirementDashboardStats } from '@/types';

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

  if (auth.configured && auth.user && auth.activeOrganization) {
    const projectService = new ProjectService(new SupabaseProjectRepository());
    const meetingService = new MeetingService(new SupabaseMeetingRepository());
    const requirementService = new RequirementService(
      new SupabaseRequirementRepository(),
    );

    const [projRes, meetingsRes, statsRes] = await Promise.all([
      projectService
        .listProjects(auth.activeOrganization.organizationId, {
          page: 1,
          pageSize: 50,
          sortBy: 'updated_at',
        })
        .catch(() => null),
      meetingService
        .listOrganizationMeetings(
          {
            userId: auth.user.id,
            organizationId: auth.activeOrganization.organizationId,
            organizationRole: auth.activeOrganization.role,
          },
          { page: 1, pageSize: 1 },
        )
        .catch(() => null),
      requirementService
        .getOrganizationDashboardStats(auth.activeOrganization.organizationId)
        .catch(() => EMPTY_STATS),
    ]);

    if (projRes) {
      orgProjects = projRes.items.slice(0, 5);
      orgProjectTotal = projRes.total;
      activeProjectsCount = projRes.items.filter((p) => p.status === 'active').length;
    }
    if (meetingsRes) {
      totalMeetings = meetingsRes.total;
    }
    requirementStats = statsRes;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome${auth.user?.fullName ? `, ${auth.user.fullName}` : ''}`}
        description={`Active workspace: ${auth.activeOrganization?.name ?? 'ScopeGuard'} (${auth.activeOrganization?.role ?? 'member'}).`}
        status="implemented"
        statusLabel="Auth, Projects, Meetings & AI Requirements Active"
      />

      <DashboardOverview
        totalProjects={orgProjectTotal}
        activeProjects={activeProjectsCount}
        totalMeetings={totalMeetings}
        requirementStats={requirementStats}
      />

      {orgProjectTotal === 0 ? (
        <EmptyState
          icon={FolderPlus}
          title={`No projects in ${auth.activeOrganization?.name ?? 'your organization'} yet`}
          description="Create your first project workspace to ingest meeting transcripts and run Gemini requirement & evidence intelligence."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/projects">
                <Button>Go to Projects &amp; Create</Button>
              </Link>
              <Link href="/settings/team">
                <Button variant="outline">Invite Teammate</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-beige">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-olive" aria-hidden="true" />
                Your Organization Projects ({orgProjectTotal})
              </CardTitle>
              <CardDescription>
                Live projects persisted in Supabase for {auth.activeOrganization?.name}.
              </CardDescription>
            </div>
            <Link href="/projects">
              <Button variant="outline" size="sm">
                Manage Projects
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-beige pt-2">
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
                        className="font-medium text-charcoal hover:underline underline-offset-4"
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
                    className="text-xs font-medium text-graphite hover:text-charcoal hover:underline"
                  >
                    Open workspace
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
