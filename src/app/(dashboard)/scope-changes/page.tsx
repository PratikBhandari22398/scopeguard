import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { ScopeChangesView } from '@/components/scope-changes/scope-changes-view';
import { getServerAuthContext } from '@/lib/auth/session';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import { ProjectService } from '@/services/projects/project.service';
import { ScopeService } from '@/services/scope/scope.service';

export const metadata: Metadata = {
  title: 'Scope Changes',
};

export const dynamic = 'force-dynamic';

export default async function ScopeChangesPage() {
  const auth = await getServerAuthContext();
  if (!auth.user || !auth.activeOrganization) {
    return null;
  }

  const projectService = new ProjectService(new SupabaseProjectRepository());
  const scopeService = new ScopeService();

  const [projectsOutcome, changesOutcome] = await Promise.all([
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
    scopeService
      .listScopeChanges(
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
        error: err instanceof Error ? err.message : 'Unable to load scope changes.',
      })),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scope Baseline & Change Intelligence"
        description="Lock immutable scope baselines, compare new requests with Gemini, assess effort/timeline/cost impact, and record client approvals."
        status="implemented"
        statusLabel="Live Workspace · Step 8"
      />
      <ScopeChangesView
        initialChanges={changesOutcome.data.items}
        projects={projectsOutcome.data.items}
        canWrite={auth.activeOrganization.role !== 'viewer'}
        loadError={projectsOutcome.error ?? changesOutcome.error}
      />
    </div>
  );
}
