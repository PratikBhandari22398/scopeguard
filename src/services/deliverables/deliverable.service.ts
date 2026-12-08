import { DomainServiceError } from '@/lib/utils/domain-api';
import { SupabaseDeliverableRepository } from '@/repositories/deliverables/deliverable.repository';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import type { ApprovalStatus, DeliverableStatus, OrgMemberRole } from '@/types/database';
import type { Deliverable } from '@/types/scope';

export interface DeliverableActorContext {
  userId: string;
  organizationId: string;
  organizationRole: OrgMemberRole;
}

function assertWriteAccess(role: OrgMemberRole): void {
  if (role === 'viewer') {
    throw new DomainServiceError(
      'FORBIDDEN',
      'Viewers have read-only access and cannot modify deliverables.',
      403,
    );
  }
}

export class DeliverableService {
  constructor(
    private readonly repo = new SupabaseDeliverableRepository(),
    private readonly projectRepo = new SupabaseProjectRepository(),
  ) {}

  async listDeliverables(
    actor: DeliverableActorContext,
    filters: {
      projectId?: string;
      status?: DeliverableStatus;
      page?: number;
      pageSize?: number;
    },
  ) {
    if (filters.projectId) {
      const project = await this.projectRepo.findById(
        actor.organizationId,
        filters.projectId,
      );
      if (!project) {
        throw new DomainServiceError('PROJECT_NOT_FOUND', 'Project not found.', 404);
      }
    }

    return this.repo.list({
      organizationId: actor.organizationId,
      ...filters,
    });
  }

  async createDeliverable(
    actor: DeliverableActorContext,
    projectId: string,
    input: {
      title: string;
      description?: string | null;
      requirementId?: string | null;
      ownerName?: string | null;
      dueDate?: string | null;
      status?: DeliverableStatus;
      progressPercent?: number;
      acceptanceCriteria?: string[];
    },
  ): Promise<Deliverable> {
    assertWriteAccess(actor.organizationRole);
    const project = await this.projectRepo.findById(actor.organizationId, projectId);
    if (!project) {
      throw new DomainServiceError('PROJECT_NOT_FOUND', 'Project not found.', 404);
    }

    return this.repo.create({
      organizationId: actor.organizationId,
      projectId,
      actorUserId: actor.userId,
      ...input,
    });
  }

  async updateDeliverable(
    actor: DeliverableActorContext,
    deliverableId: string,
    input: {
      title?: string;
      description?: string | null;
      requirementId?: string | null;
      ownerName?: string | null;
      dueDate?: string | null;
      status?: DeliverableStatus;
      progressPercent?: number;
      approvalStatus?: ApprovalStatus;
      addCriterionStatement?: string;
      toggleCriterion?: { id: string; isMet: boolean };
    },
  ): Promise<Deliverable> {
    assertWriteAccess(actor.organizationRole);
    const updated = await this.repo.update({
      organizationId: actor.organizationId,
      deliverableId,
      actorUserId: actor.userId,
      ...input,
    });
    if (!updated) {
      throw new DomainServiceError(
        'DELIVERABLE_NOT_FOUND',
        'Deliverable not found.',
        404,
      );
    }
    return updated;
  }

  async deleteDeliverable(
    actor: DeliverableActorContext,
    deliverableId: string,
  ): Promise<void> {
    assertWriteAccess(actor.organizationRole);
    const deleted = await this.repo.softDelete(actor.organizationId, deliverableId);
    if (!deleted) {
      throw new DomainServiceError(
        'DELIVERABLE_NOT_FOUND',
        'Deliverable not found.',
        404,
      );
    }
  }
}
