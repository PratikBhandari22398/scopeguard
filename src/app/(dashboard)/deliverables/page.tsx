import type { Metadata } from 'next';
import { DeliverablesView } from '@/components/deliverables/deliverables-view';
import { PageHeader } from '@/components/layout/page-header';
import { getServerAuthContext } from '@/lib/auth/session';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import { DeliverableService } from '@/services/deliverables/deliverable.service';
import { ProjectService } from '@/services/projects/project.service';

export const metadata: Metadata = {
  title: 'Deliverables',
};

export const dynamic = 'force-dynamic';

export default async function DeliverablesPage() {
  const auth = await getServerAuthContext();
  if (!auth.user || !auth.activeOrganization) {
    return null;
  }

  const projectService = new ProjectService(new SupabaseProjectRepository());
  const deliverableService = new DeliverableService();

  const [projectsOutcome, deliverablesOutcome] = await Promise.all([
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
    deliverableService
      .listDeliverables(
        {
          userId: auth.user.id,
          organizationId: auth.activeOrganization.organizationId,
          organizationRole: auth.activeOrganization.role,
        },
        { page: 1, pageSize: 100 },
      )
      .then((data) => ({ data, error: null as string | null }))
      .catch((err) => ({
        data: { items: [], total: 0, page: 1, pageSize: 100, totalPages: 1 },
        error: err instanceof Error ? err.message : 'Unable to load deliverables.',
      })),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Deliverables & Acceptance Criteria"
        description="Track client deliverables, owners, due dates, progress, and verifiable acceptance criteria across projects."
        status="implemented"
        statusLabel="Live Workspace · Step 9A"
      />
      <DeliverablesView
        initialItems={deliverablesOutcome.data.items}
        projects={projectsOutcome.data.items}
        canWrite={auth.activeOrganization.role !== 'viewer'}
        loadError={projectsOutcome.error ?? deliverablesOutcome.error}
      />
    </div>
  );
}
