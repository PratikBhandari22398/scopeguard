import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { RequirementsView } from '@/components/requirements/requirements-view';
import { getServerAuthContext } from '@/lib/auth/session';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import { SupabaseRequirementRepository } from '@/repositories/requirements/requirement.repository';
import { ProjectService } from '@/services/projects/project.service';
import { RequirementService } from '@/services/requirements/requirement.service';
import type { RequirementDashboardStats } from '@/types';

export const metadata: Metadata = {
  title: 'Requirements',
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

export default async function RequirementsPage() {
  const auth = await getServerAuthContext();
  if (!auth.user || !auth.activeOrganization) {
    return null;
  }

  const projectService = new ProjectService(new SupabaseProjectRepository());
  const requirementService = new RequirementService(new SupabaseRequirementRepository());

  const [projectsOutcome, requirementsOutcome] = await Promise.all([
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
    requirementService
      .listOrganizationRequirements(
        {
          userId: auth.user.id,
          organizationId: auth.activeOrganization.organizationId,
          organizationRole: auth.activeOrganization.role,
        },
        { page: 1, pageSize: 25, sortBy: 'newest' },
      )
      .then((data) => ({ data, error: null as string | null }))
      .catch((err) => ({
        data: {
          items: [],
          total: 0,
          page: 1,
          pageSize: 25,
          totalPages: 1,
          stats: EMPTY_STATS,
        },
        error: err instanceof Error ? err.message : 'Unable to load requirements.',
      })),
  ]);

  const loadError = projectsOutcome.error ?? requirementsOutcome.error;
  const canWrite = auth.activeOrganization.role !== 'viewer';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Requirements & Evidence Registry"
        description="Gemini-extracted requirements with verified verbatim quotes, AI classification, human review, and separate stakeholder approval."
        status="implemented"
        statusLabel="Live Workspace · Step 6"
      />
      <RequirementsView
        initialItems={requirementsOutcome.data.items}
        initialStats={requirementsOutcome.data.stats}
        initialPage={requirementsOutcome.data.page}
        initialTotal={requirementsOutcome.data.total}
        initialTotalPages={requirementsOutcome.data.totalPages}
        projects={projectsOutcome.data.items}
        canWrite={canWrite}
        loadError={loadError}
      />
    </div>
  );
}
