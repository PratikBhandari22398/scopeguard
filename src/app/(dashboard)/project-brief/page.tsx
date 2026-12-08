import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { ProjectBriefView } from '@/components/shared/project-brief-view';
import { getServerAuthContext } from '@/lib/auth/session';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import { ProjectBriefService } from '@/services/brief/project-brief.service';
import { ProjectService } from '@/services/projects/project.service';

export const metadata: Metadata = {
  title: 'Project Brief',
};

export const dynamic = 'force-dynamic';

export default async function ProjectBriefPage() {
  const auth = await getServerAuthContext();
  if (!auth.user || !auth.activeOrganization) {
    return null;
  }

  const projectService = new ProjectService(new SupabaseProjectRepository());
  const briefService = new ProjectBriefService();

  const projectsOutcome = await projectService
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
    }));

  const firstProjectId = projectsOutcome.data.items[0]?.id;
  const briefOutcome = firstProjectId
    ? await briefService
        .generateDynamicBrief(
          {
            userId: auth.user.id,
            organizationId: auth.activeOrganization.organizationId,
            organizationRole: auth.activeOrganization.role,
          },
          firstProjectId,
        )
        .then((brief) => ({ brief, error: null as string | null }))
        .catch((err) => ({
          brief: null,
          error: err instanceof Error ? err.message : 'Unable to generate brief.',
        }))
    : { brief: null, error: null as string | null };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Living Project Brief"
        description="Dynamic, database-backed project brief combining approved scope, requirements, deliverables, decisions, action items, risks, and client clarifications."
        status="implemented"
        statusLabel="Live Workspace · Step 9C"
      />
      <ProjectBriefView
        initialBrief={briefOutcome.brief}
        projects={projectsOutcome.data.items}
        canWrite={auth.activeOrganization.role !== 'viewer'}
        loadError={projectsOutcome.error ?? briefOutcome.error}
      />
    </div>
  );
}
