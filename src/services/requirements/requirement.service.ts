import type {
  RequirementProjectAccess,
  RequirementRepository,
} from '@/repositories/requirements/requirement.repository';
import {
  requirementListQuerySchema,
  reviewRequirementSchema,
  updateRequirementSchema,
  type ReviewRequirementBody,
  type UpdateRequirementBody,
} from '@/lib/validations/requirement';
import type {
  AiExtractionRun,
  PaginatedRequirementsResult,
  Requirement,
  RequirementDashboardStats,
  RequirementEvidence,
  RequirementListQuery,
} from '@/types';
import type { ApprovalStatus, OrgMemberRole, RequirementStatus } from '@/types/database';

export class RequirementAuthorizationError extends Error {
  readonly statusCode: number;
  readonly code: string;

  constructor(message: string, statusCode = 403, code = 'REQUIREMENT_ERROR') {
    super(message);
    this.name = 'RequirementAuthorizationError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface RequirementActorContext {
  userId: string;
  organizationId: string;
  organizationRole: OrgMemberRole;
}

export class RequirementService {
  constructor(private readonly requirementRepository: RequirementRepository) {}

  private canWriteProject(
    actor: RequirementActorContext,
    access: RequirementProjectAccess,
  ): boolean {
    if (actor.organizationRole === 'owner' || actor.organizationRole === 'admin') {
      return true;
    }
    if (actor.organizationRole === 'viewer') return false;
    if (
      access.projectOwnerId === actor.userId ||
      access.projectCreatedBy === actor.userId
    ) {
      return true;
    }
    return (
      access.projectMemberRole === null ||
      access.projectMemberRole === 'lead' ||
      access.projectMemberRole === 'editor'
    );
  }

  private async requireProjectReadAccess(
    actor: RequirementActorContext,
    projectId: string,
  ): Promise<RequirementProjectAccess> {
    const access = await this.requirementRepository.getProjectAccess(
      actor.organizationId,
      projectId,
      actor.userId,
    );
    if (!access.exists) {
      throw new RequirementAuthorizationError(
        'Project not found in active organization.',
        404,
        'PROJECT_NOT_FOUND',
      );
    }
    return access;
  }

  private async requireRequirementReadAccess(
    actor: RequirementActorContext,
    requirementId: string,
  ): Promise<{ requirement: Requirement; access: RequirementProjectAccess }> {
    const requirement = await this.requirementRepository.findById(
      requirementId,
      actor.organizationId,
    );
    if (!requirement) {
      throw new RequirementAuthorizationError(
        'Requirement not found in active organization.',
        404,
        'REQUIREMENT_NOT_FOUND',
      );
    }
    const access = await this.requireProjectReadAccess(actor, requirement.projectId);
    return { requirement, access };
  }

  async listRequirements(projectId: string): Promise<Requirement[]> {
    return this.requirementRepository.listByProject(projectId);
  }

  async getRequirement(requirementId: string): Promise<Requirement | null> {
    return this.requirementRepository.findById(requirementId);
  }

  async listProjectRequirements(
    actor: RequirementActorContext,
    projectId: string,
    query: RequirementListQuery = {},
  ): Promise<PaginatedRequirementsResult> {
    await this.requireProjectReadAccess(actor, projectId);
    const validated = requirementListQuerySchema.parse(query);
    return this.requirementRepository.listPaginatedByOrganization(actor.organizationId, {
      ...validated,
      projectId,
    });
  }

  async listOrganizationRequirements(
    actor: RequirementActorContext,
    query: RequirementListQuery = {},
  ): Promise<PaginatedRequirementsResult> {
    const validated = requirementListQuerySchema.parse(query);
    return this.requirementRepository.listPaginatedByOrganization(
      actor.organizationId,
      validated,
    );
  }

  async getOrganizationDashboardStats(
    organizationId: string,
  ): Promise<RequirementDashboardStats> {
    return this.requirementRepository.getOrganizationStats(organizationId);
  }

  async getRequirementDetail(
    actor: RequirementActorContext,
    requirementId: string,
  ): Promise<Requirement> {
    const { requirement } = await this.requireRequirementReadAccess(actor, requirementId);
    return requirement;
  }

  async listRequirementEvidence(
    actor: RequirementActorContext,
    requirementId: string,
  ): Promise<RequirementEvidence[]> {
    const { requirement } = await this.requireRequirementReadAccess(actor, requirementId);
    return this.requirementRepository.listEvidenceByRequirement(
      actor.organizationId,
      requirement.id,
    );
  }

  async listMeetingExtractionRuns(
    actor: RequirementActorContext,
    projectId: string,
    meetingId: string,
  ): Promise<AiExtractionRun[]> {
    await this.requireProjectReadAccess(actor, projectId);
    return this.requirementRepository.listExtractionRunsByMeeting(
      actor.organizationId,
      meetingId,
    );
  }

  async updateRequirement(
    actor: RequirementActorContext,
    requirementId: string,
    input: UpdateRequirementBody,
  ): Promise<Requirement> {
    const { requirement, access } = await this.requireRequirementReadAccess(
      actor,
      requirementId,
    );
    if (!this.canWriteProject(actor, access)) {
      throw new RequirementAuthorizationError(
        'Viewers cannot edit project requirements.',
        403,
        'FORBIDDEN',
      );
    }

    const validated = updateRequirementSchema.parse(input);
    return this.requirementRepository.updateRequirement({
      organizationId: actor.organizationId,
      requirementId: requirement.id,
      actorUserId: actor.userId,
      title: validated.title,
      description: validated.description,
      category: validated.category,
      reviewNotes: validated.reviewNotes,
    });
  }

  async reviewRequirement(
    actor: RequirementActorContext,
    requirementId: string,
    input: ReviewRequirementBody,
  ): Promise<Requirement> {
    const { requirement, access } = await this.requireRequirementReadAccess(
      actor,
      requirementId,
    );
    if (!this.canWriteProject(actor, access)) {
      throw new RequirementAuthorizationError(
        'Viewers cannot review or confirm project requirements.',
        403,
        'FORBIDDEN',
      );
    }

    const validated = reviewRequirementSchema.parse(input);

    let newHumanReviewStatus: ApprovalStatus;
    let newStatus: RequirementStatus;

    switch (validated.action) {
      case 'confirm':
        newHumanReviewStatus = 'approved';
        // Confirmation by internal reviewer preserves missing/contradictory visibility if unresolved
        newStatus =
          requirement.status === 'contradictory'
            ? 'contradictory'
            : requirement.evidenceAvailability === 'none'
              ? 'missing'
              : 'confirmed';
        break;
      case 'reject':
        newHumanReviewStatus = 'rejected';
        newStatus = requirement.status;
        break;
      case 'mark_unclear':
        newHumanReviewStatus = 'pending_review';
        newStatus = 'unclear';
        break;
      case 'reset_pending':
        newHumanReviewStatus = 'pending_review';
        newStatus = 'pending';
        break;
    }

    return this.requirementRepository.recordReview({
      organizationId: actor.organizationId,
      requirementId: requirement.id,
      reviewerUserId: actor.userId,
      action: validated.action,
      newHumanReviewStatus,
      newStatus,
      reviewNotes: validated.reviewNotes,
      editedDescription: validated.editedDescription,
    });
  }
}
