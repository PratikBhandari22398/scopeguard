import type { Metadata } from 'next';
import { DecisionsView } from '@/components/decisions/decisions-view';
import { PageHeader } from '@/components/layout/page-header';
import { getServerAuthContext } from '@/lib/auth/session';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import { DecisionService } from '@/services/decisions/decision.service';
import { ProjectService } from '@/services/projects/project.service';
import type { DecisionDashboardStats } from '@/types/decision';

export const metadata: Metadata = {
  title: 'Decisions',
};

export const dynamic = 'force-dynamic';

const EMPTY_STATS: DecisionDashboardStats = {
  total: 0,
  proposed: 0,
  accepted: 0,
  rejected: 0,
  superseded: 0,
};

export default async function DecisionsPage() {
  const auth = await getServerAuthContext();
  if (!auth.user || !auth.activeOrganization) {
    return null;
  }

  const projectService = new ProjectService(new SupabaseProjectRepository());
  const decisionService = new DecisionService();

  const [projectsOutcome, decisionsOutcome] = await Promise.all([
    projectService
      .listProjects(auth.activeOrganization.organizationId, {
        page: 1,
        pageSize: 50,
        sortBy: 'updated_at',
        status: 'all',
      })
      .then((data) => ({ data, error: null as string | null }))
      .catch((err) => ({
        data: { items: [], total: 0, page: 1, pageSize: 50, totalPages: 1 },
        error: err instanceof Error ? err.message : 'Unable to load projects.',
      })),
    decisionService
      .listDecisions(
        {
          userId: auth.user.id,
          organizationId: auth.activeOrganization.organizationId,
          organizationRole: auth.activeOrganization.role,
        },
        { page: 1, pageSize: 100 },
      )
      .then((data) => ({ data, error: null as string | null }))
      .catch((err) => ({
        data: {
          items: [],
          total: 0,
          page: 1,
          pageSize: 100,
          totalPages: 1,
          stats: EMPTY_STATS,
        },
        error: err instanceof Error ? err.message : 'Unable to load decisions.',
      })),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Decision Intelligence Log"
        description="Track architectural, scope, and commercial decisions extracted from transcripts or recorded manually with full review history."
        status="implemented"
        statusLabel="Live Workspace · Step 7"
      />
      <DecisionsView
        initialItems={decisionsOutcome.data.items}
        initialStats={decisionsOutcome.data.stats}
        projects={projectsOutcome.data.items}
        canWrite={auth.activeOrganization.role !== 'viewer'}
        loadError={projectsOutcome.error ?? decisionsOutcome.error}
      />
    </div>
  );
}
