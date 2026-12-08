import { GeminiActionItemProvider } from '@/lib/ai/gemini-action-item-provider';
import { DomainServiceError } from '@/lib/utils/domain-api';
import { SupabaseActionItemRepository } from '@/repositories/action-items/action-item.repository';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import type {
  ActionItemPriority,
  ActionItemStatus,
  OrgMemberRole,
} from '@/types/database';
import type { ActionItem } from '@/types/scope';

export interface ActionItemActorContext {
  userId: string;
  organizationId: string;
  organizationRole: OrgMemberRole;
}

function assertWriteAccess(role: OrgMemberRole): void {
  if (role === 'viewer') {
    throw new DomainServiceError(
      'FORBIDDEN',
      'Viewers have read-only access and cannot modify action items.',
      403,
    );
  }
}

function quoteInTranscript(quote: string, transcript: string): boolean {
  const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
  const q = norm(quote);
  return Boolean(q) && norm(transcript).includes(q);
}

function safeIsoOrNull(raw: string | null): string | null {
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export class ActionItemService {
  constructor(
    private readonly repo = new SupabaseActionItemRepository(),
    private readonly projectRepo = new SupabaseProjectRepository(),
    private readonly meetingRepo = new SupabaseMeetingRepository(),
  ) {}

  async listActionItems(
    actor: ActionItemActorContext,
    filters: {
      projectId?: string;
      status?: ActionItemStatus;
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

  async createActionItem(
    actor: ActionItemActorContext,
    projectId: string,
    input: {
      title: string;
      description?: string | null;
      priority?: ActionItemPriority;
      assigneeName?: string | null;
      dueDate?: string | null;
      status?: ActionItemStatus;
      requirementId?: string | null;
      meetingId?: string | null;
      decisionId?: string | null;
      sourceQuote?: string | null;
      speaker?: string | null;
      timestampLabel?: string | null;
    },
  ): Promise<ActionItem> {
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

  async updateActionItem(
    actor: ActionItemActorContext,
    itemId: string,
    input: {
      title?: string;
      description?: string | null;
      priority?: ActionItemPriority;
      assigneeName?: string | null;
      dueDate?: string | null;
      status?: ActionItemStatus;
      requirementId?: string | null;
      decisionId?: string | null;
    },
  ): Promise<ActionItem> {
    assertWriteAccess(actor.organizationRole);
    const updated = await this.repo.update({
      organizationId: actor.organizationId,
      itemId,
      ...input,
    });
    if (!updated) {
      throw new DomainServiceError(
        'ACTION_ITEM_NOT_FOUND',
        'Action item not found.',
        404,
      );
    }
    return updated;
  }

  async deleteActionItem(actor: ActionItemActorContext, itemId: string): Promise<void> {
    assertWriteAccess(actor.organizationRole);
    const deleted = await this.repo.softDelete(actor.organizationId, itemId);
    if (!deleted) {
      throw new DomainServiceError(
        'ACTION_ITEM_NOT_FOUND',
        'Action item not found.',
        404,
      );
    }
  }

  async extractFromMeeting(
    actor: ActionItemActorContext,
    meetingId: string,
  ): Promise<{
    created: ActionItem[];
    skippedDuplicates: number;
    model: string;
    latencyMs: number;
  }> {
    assertWriteAccess(actor.organizationRole);

    const meeting = await this.meetingRepo.findById(actor.organizationId, meetingId);
    if (!meeting) {
      throw new DomainServiceError('MEETING_NOT_FOUND', 'Meeting not found.', 404);
    }
    if (!meeting.transcriptText || meeting.transcriptText.trim().length < 20) {
      throw new DomainServiceError(
        'NO_TRANSCRIPT',
        'Meeting must have a transcript before extracting action items.',
        400,
      );
    }

    const project = await this.projectRepo.findById(
      actor.organizationId,
      meeting.projectId,
    );
    if (!project) {
      throw new DomainServiceError('PROJECT_NOT_FOUND', 'Project not found.', 404);
    }

    const provider = new GeminiActionItemProvider();
    const completion = await provider.extractActionItems({
      projectName: project.name,
      meetingTitle: meeting.title,
      transcriptText: meeting.transcriptText,
    });

    const grounded = completion.parsed.actionItems
      .filter((item) => quoteInTranscript(item.sourceQuote, meeting.transcriptText!))
      .map((item) => ({
        title: item.title,
        description: item.description,
        assigneeName: item.assigneeName,
        dueDate: safeIsoOrNull(item.dueDateIso),
        priority: item.priority,
        sourceQuote: item.sourceQuote,
        speaker: item.speaker,
        timestampLabel: item.timestampLabel,
      }));

    const persisted = await this.repo.persistExtractedBatch({
      organizationId: actor.organizationId,
      projectId: project.id,
      meetingId: meeting.id,
      actorUserId: actor.userId,
      items: grounded,
    });

    return {
      created: persisted.created,
      skippedDuplicates: persisted.skippedDuplicates,
      model: completion.model,
      latencyMs: completion.latencyMs,
    };
  }
}
