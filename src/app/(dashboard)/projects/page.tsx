import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { ProjectsView } from '@/components/projects/projects-view';
import { getServerAuthContext } from '@/lib/auth/session';
import { SupabaseOrganizationRepository } from '@/repositories/organizations/organization.repository';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import { ProjectService } from '@/services/projects/project.service';
import type { PaginatedProjectsResult } from '@/types';

export const metadata: Metadata = {
  title: 'Projects',
};

export const dynamic = 'force-dynamic';

export default async function ProjectsPage() {
  const auth = await getServerAuthContext();

  if (!auth.user || !auth.activeOrganization) {
    return null;
  }

  let initialResult: PaginatedProjectsResult = {
    items: [],
    total: 0,
    page: 1,
    pageSize: 9,
    totalPages: 1,
  };
  let initialError: string | null = null;

  try {
    const projectService = new ProjectService(new SupabaseProjectRepository());
    initialResult = await projectService.listProjects(
      auth.activeOrganization.organizationId,
      { page: 1, pageSize: 9, sortBy: 'updated_at', status: 'all' },
    );
  } catch (err) {
    initialError =
      err instanceof Error ? err.message : 'Unable to load projects from Supabase.';
  }

  const orgRepo = new SupabaseOrganizationRepository();
  const orgMembers = await orgRepo
    .listMembers(auth.activeOrganization.organizationId)
    .catch(() => []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description={`Manage client engagements and delivery workspaces inside ${auth.activeOrganization.name}.`}
        status="implemented"
        statusLabel="Supabase Multi-Tenant CRUD"
      />
      <ProjectsView
        initialResult={initialResult}
        currentUserId={auth.user.id}
        organizationRole={auth.activeOrganization.role}
        orgMembers={orgMembers}
        initialError={initialError}
      />
    </div>
  );
}
