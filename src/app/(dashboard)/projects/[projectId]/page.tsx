import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProjectDetailWorkspace } from '@/components/projects/project-detail-workspace';
import { getServerAuthContext } from '@/lib/auth/session';
import { projectIdParamSchema } from '@/lib/validations/project';
import { SupabaseOrganizationRepository } from '@/repositories/organizations/organization.repository';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import { ProjectService } from '@/services/projects/project.service';

export const metadata: Metadata = {
  title: 'Project Workspace',
};

export const dynamic = 'force-dynamic';

export default async function ProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { projectId } = await params;
  const resolvedSearchParams = await searchParams;
  const parsedParam = projectIdParamSchema.safeParse({ projectId });
  if (!parsedParam.success) {
    notFound();
  }

  const auth = await getServerAuthContext();
  if (!auth.user || !auth.activeOrganization) {
    notFound();
  }

  const projectService = new ProjectService(new SupabaseProjectRepository());
  const project = await projectService.getProject(
    auth.activeOrganization.organizationId,
    parsedParam.data.projectId,
  );

  if (!project) {
    notFound();
  }

  const orgRepo = new SupabaseOrganizationRepository();
  const orgMembers = await orgRepo
    .listMembers(auth.activeOrganization.organizationId)
    .catch(() => []);

  return (
    <ProjectDetailWorkspace
      initialProject={project}
      orgMembers={orgMembers}
      currentUserId={auth.user.id}
      organizationRole={auth.activeOrganization.role}
      initialTab={resolvedSearchParams?.tab}
    />
  );
}
