import { isValidProjectStatusTransition } from '@/lib/constants/statuses';
import {
  assignProjectMemberSchema,
  createProjectSchema,
  projectListQuerySchema,
  updateProjectSchema,
} from '@/lib/validations/project';
import type { ProjectRepository } from '@/repositories/projects/project.repository';
import type {
  CreateProjectInput,
  PaginatedProjectsResult,
  Project,
  ProjectListQuery,
  ProjectMember,
  UpdateProjectInput,
} from '@/types';
import type { OrgMemberRole, ProjectMemberRole } from '@/types/database';

export class ProjectAuthorizationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 403) {
    super(message);
    this.name = 'ProjectAuthorizationError';
    this.statusCode = statusCode;
  }
}

export interface ProjectActorContext {
  userId: string;
  organizationId: string;
  organizationRole: OrgMemberRole;
}

export class ProjectService {
  constructor(private readonly projectRepository: ProjectRepository) {}

  private canCreateProject(orgRole: OrgMemberRole): boolean {
    return orgRole === 'owner' || orgRole === 'admin' || orgRole === 'member';
  }

  private async canEditProject(
    actor: ProjectActorContext,
    project: Project,
  ): Promise<boolean> {
    if (actor.organizationRole === 'owner' || actor.organizationRole === 'admin') {
      return true;
    }
    if (actor.organizationRole === 'viewer') return false;
    if (project.ownerUserId === actor.userId || project.createdBy === actor.userId) {
      return true;
    }
    const projectRole = await this.projectRepository.getMemberRole(
      project.id,
      actor.userId,
    );
    return projectRole === null || projectRole === 'lead' || projectRole === 'editor';
  }

  private async canAdminProject(
    actor: ProjectActorContext,
    project: Project,
  ): Promise<boolean> {
    if (actor.organizationRole === 'owner' || actor.organizationRole === 'admin') {
      return true;
    }
    if (project.ownerUserId === actor.userId || project.createdBy === actor.userId) {
      return true;
    }
    const projectRole = await this.projectRepository.getMemberRole(
      project.id,
      actor.userId,
    );
    return projectRole === 'lead';
  }

  async listProjects(
    organizationId: string,
    query: ProjectListQuery = {},
  ): Promise<PaginatedProjectsResult> {
    const validated = projectListQuerySchema.parse(query);
    return this.projectRepository.listByOrganization(organizationId, validated);
  }

  async getProject(organizationId: string, projectId: string): Promise<Project | null> {
    return this.projectRepository.findById(organizationId, projectId);
  }

  async createProject(
    actor: ProjectActorContext,
    input: CreateProjectInput,
  ): Promise<Project> {
    if (!this.canCreateProject(actor.organizationRole)) {
      throw new ProjectAuthorizationError(
        'Viewers cannot create projects in this organization.',
      );
    }

    const validated = createProjectSchema.parse(input);
    const ownerId = validated.ownerUserId ?? actor.userId;

    const ownerInOrg = await this.projectRepository.isUserOrganizationMember(
      actor.organizationId,
      ownerId,
    );
    if (!ownerInOrg) {
      throw new ProjectAuthorizationError(
        'Selected project owner must belong to the active organization.',
        400,
      );
    }

    for (const memberId of validated.assignedMemberIds) {
      const inOrg = await this.projectRepository.isUserOrganizationMember(
        actor.organizationId,
        memberId,
      );
      if (!inOrg) {
        throw new ProjectAuthorizationError(
          'All assigned team members must belong to the active organization.',
          400,
        );
      }
    }

    return this.projectRepository.create(actor.organizationId, actor.userId, {
      ...validated,
      ownerUserId: ownerId,
    });
  }

  async updateProject(
    actor: ProjectActorContext,
    projectId: string,
    input: UpdateProjectInput,
  ): Promise<Project> {
    const existing = await this.projectRepository.findById(
      actor.organizationId,
      projectId,
    );
    if (!existing) {
      throw new ProjectAuthorizationError('Project not found.', 404);
    }

    const editable = await this.canEditProject(actor, existing);
    if (!editable) {
      throw new ProjectAuthorizationError(
        'You do not have permission to edit this project.',
      );
    }

    const validated = updateProjectSchema.parse(input);

    // Date range validation against merged startDate/expectedDeadline
    const effectiveStart =
      validated.startDate !== undefined ? validated.startDate : existing.startDate;
    const effectiveDeadline =
      validated.expectedDeadline !== undefined
        ? validated.expectedDeadline
        : existing.expectedDeadline;
    if (effectiveStart && effectiveDeadline && effectiveDeadline < effectiveStart) {
      throw new ProjectAuthorizationError(
        'Expected deadline cannot be earlier than the project start date.',
        400,
      );
    }

    let archivedAtUpdate: string | null | undefined;
    if (validated.status && validated.status !== existing.status) {
      if (!isValidProjectStatusTransition(existing.status, validated.status)) {
        throw new ProjectAuthorizationError(
          `Invalid status transition from "${existing.status}" to "${validated.status}".`,
          400,
        );
      }

      const isArchiveOrRestore =
        validated.status === 'archived' || existing.status === 'archived';
      if (isArchiveOrRestore) {
        const isAdmin = await this.canAdminProject(actor, existing);
        if (!isAdmin) {
          throw new ProjectAuthorizationError(
            'Only organization owners/admins or project leads can archive or restore projects.',
          );
        }
        archivedAtUpdate =
          validated.status === 'archived' ? new Date().toISOString() : null;
      }
    }

    if (validated.ownerUserId) {
      const isAdmin = await this.canAdminProject(actor, existing);
      if (!isAdmin) {
        throw new ProjectAuthorizationError(
          'Only organization owners/admins or project leads can reassign the project owner.',
        );
      }
      const ownerInOrg = await this.projectRepository.isUserOrganizationMember(
        actor.organizationId,
        validated.ownerUserId,
      );
      if (!ownerInOrg) {
        throw new ProjectAuthorizationError(
          'Project owner must belong to the active organization.',
          400,
        );
      }
    }

    return this.projectRepository.update(actor.organizationId, projectId, {
      ...validated,
      archivedAt: archivedAtUpdate,
    });
  }

  async assignMember(
    actor: ProjectActorContext,
    projectId: string,
    input: { userId: string; role: ProjectMemberRole },
  ): Promise<ProjectMember> {
    const existing = await this.projectRepository.findById(
      actor.organizationId,
      projectId,
    );
    if (!existing) {
      throw new ProjectAuthorizationError('Project not found.', 404);
    }

    const isAdmin = await this.canAdminProject(actor, existing);
    if (!isAdmin) {
      throw new ProjectAuthorizationError(
        'Only organization owners/admins or project leads can assign team members.',
      );
    }

    const validated = assignProjectMemberSchema.parse(input);
    const inOrg = await this.projectRepository.isUserOrganizationMember(
      actor.organizationId,
      validated.userId,
    );
    if (!inOrg) {
      throw new ProjectAuthorizationError(
        'User does not belong to the active organization.',
        400,
      );
    }

    return this.projectRepository.upsertMember(
      projectId,
      validated.userId,
      validated.role,
    );
  }

  async removeMember(
    actor: ProjectActorContext,
    projectId: string,
    targetUserId: string,
  ): Promise<void> {
    const existing = await this.projectRepository.findById(
      actor.organizationId,
      projectId,
    );
    if (!existing) {
      throw new ProjectAuthorizationError('Project not found.', 404);
    }

    const isAdmin = await this.canAdminProject(actor, existing);
    if (!isAdmin) {
      throw new ProjectAuthorizationError(
        'Only organization owners/admins or project leads can remove team members.',
      );
    }

    if (existing.ownerUserId === targetUserId) {
      throw new ProjectAuthorizationError(
        'Reassign the project owner before removing this user from the project.',
        400,
      );
    }

    await this.projectRepository.removeMember(projectId, targetUserId);
  }

  async deleteProjectSafely(
    actor: ProjectActorContext,
    projectId: string,
  ): Promise<{ mode: 'deleted' }> {
    const existing = await this.projectRepository.findById(
      actor.organizationId,
      projectId,
    );
    if (!existing) {
      throw new ProjectAuthorizationError('Project not found.', 404);
    }

    const isAdmin = await this.canAdminProject(actor, existing);
    if (!isAdmin) {
      throw new ProjectAuthorizationError(
        'Only organization owners/admins or project leads can delete projects.',
      );
    }

    const deps = await this.projectRepository.countDependentRecords(projectId);
    const totalHistory =
      deps.meetings + deps.requirements + deps.decisions + deps.scopeVersions;
    if (totalHistory > 0) {
      throw new ProjectAuthorizationError(
        'Project contains existing meeting, requirement, decision, or scope history and cannot be permanently deleted. Archive the project instead.',
        409,
      );
    }

    await this.projectRepository.deleteEmptyProject(actor.organizationId, projectId);
    return { mode: 'deleted' };
  }
}
