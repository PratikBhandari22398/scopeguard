import type { Metadata } from 'next';
import { ActionItemsView } from '@/components/action-items/action-items-view';
import { PageHeader } from '@/components/layout/page-header';
import { getServerAuthContext } from '@/lib/auth/session';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import { ActionItemService } from '@/services/action-items/action-item.service';
import { ProjectService } from '@/services/projects/project.service';

export const metadata: Metadata = {
  title: 'Action Items',
};

export const dynamic = 'force-dynamic';

export default async function ActionItemsPage() {
  const auth = await getServerAuthContext();
  if (!auth.user || !auth.activeOrganization) {
    return null;
  }

  const projectService = new ProjectService(new SupabaseProjectRepository());
  const actionItemService = new ActionItemService();

  const [projectsOutcome, actionItemsOutcome] = await Promise.all([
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
    actionItemService
      .listActionItems(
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
        error: err instanceof Error ? err.message : 'Unable to load action items.',
      })),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Action Items & Commitments"
        description="Track follow-up owners, due dates, overdue alerts, and transcript-grounded commitments across projects."
        status="implemented"
        statusLabel="Live Workspace · Step 9B"
      />
      <ActionItemsView
        initialItems={actionItemsOutcome.data.items}
        projects={projectsOutcome.data.items}
        canWrite={auth.activeOrganization.role !== 'viewer'}
        loadError={projectsOutcome.error ?? actionItemsOutcome.error}
      />
    </div>
  );
}
