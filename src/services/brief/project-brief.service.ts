import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DomainServiceError } from '@/lib/utils/domain-api';
import { SupabaseActionItemRepository } from '@/repositories/action-items/action-item.repository';
import { SupabaseClarificationRepository } from '@/repositories/clarifications/clarification.repository';
import { SupabaseDecisionRepository } from '@/repositories/decisions/decision.repository';
import { SupabaseDeliverableRepository } from '@/repositories/deliverables/deliverable.repository';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import {
  SupabaseScopeChangeRepository,
  SupabaseScopeVersionRepository,
} from '@/repositories/scope-versions/scope-version.repository';
import type { ClarificationStatus, OrgMemberRole } from '@/types/database';
import type { ClarificationQuestion, DynamicProjectBrief } from '@/types/scope';

export interface BriefActorContext {
  userId: string;
  organizationId: string;
  organizationRole: OrgMemberRole;
}

function assertWriteAccess(role: OrgMemberRole): void {
  if (role === 'viewer') {
    throw new DomainServiceError(
      'FORBIDDEN',
      'Viewers have read-only access and cannot modify clarifications.',
      403,
    );
  }
}

export class ProjectBriefService {
  constructor(
    private readonly projectRepo = new SupabaseProjectRepository(),
    private readonly versionRepo = new SupabaseScopeVersionRepository(),
    private readonly changeRepo = new SupabaseScopeChangeRepository(),
    private readonly deliverableRepo = new SupabaseDeliverableRepository(),
    private readonly decisionRepo = new SupabaseDecisionRepository(),
    private readonly actionItemRepo = new SupabaseActionItemRepository(),
    private readonly clarificationRepo = new SupabaseClarificationRepository(),
  ) {}

  async generateDynamicBrief(
    actor: BriefActorContext,
    projectId: string,
  ): Promise<DynamicProjectBrief> {
    const project = await this.projectRepo.findById(actor.organizationId, projectId);
    if (!project) {
      throw new DomainServiceError('PROJECT_NOT_FOUND', 'Project not found.', 404);
    }

    const supabase = await createSupabaseServerClient();

    const [
      reqsRes,
      activeVersion,
      approvals,
      changesRes,
      deliverablesRes,
      decisionsRes,
      actionItemsRes,
      clarifications,
    ] = await Promise.all([
      supabase
        .from('requirements')
        .select(
          'id, code, title, description, category, extraction_status, status, human_review_status, client_approval_status',
        )
        .eq('organization_id', actor.organizationId)
        .eq('project_id', projectId)
        .is('deleted_at', null)
        .order('code', { ascending: true }),
      this.versionRepo.getActiveBaseline(actor.organizationId, projectId),
      this.versionRepo.listApprovalsByProject(actor.organizationId, projectId),
      this.changeRepo.list({
        organizationId: actor.organizationId,
        projectId,
        page: 1,
        pageSize: 100,
      }),
      this.deliverableRepo.list({
        organizationId: actor.organizationId,
        projectId,
        page: 1,
        pageSize: 100,
      }),
      this.decisionRepo.list({
        organizationId: actor.organizationId,
        projectId,
        page: 1,
        pageSize: 100,
      }),
      this.actionItemRepo.list({
        organizationId: actor.organizationId,
        projectId,
        page: 1,
        pageSize: 100,
      }),
      this.clarificationRepo.listByProject(actor.organizationId, projectId),
    ]);

    const reqRows = reqsRes.data ?? [];
    const approvedRequirements = reqRows.filter(
      (r) => r.client_approval_status === 'approved',
    );
    const pendingRequirements = reqRows.filter(
      (r) => r.human_review_status === 'pending_review',
    );

    const openScopeChanges = changesRes.items.filter(
      (c) => c.reviewStatus === 'pending_review',
    );
    const deliverablesCompleted = deliverablesRes.items.filter(
      (d) => d.status === 'completed',
    );
    const openActionItems = actionItemsRes.items.filter((a) => a.status !== 'completed');
    const overdueActionItems = openActionItems.filter((a) => a.isOverdue);
    const openClarifications = clarifications.filter(
      (q) => q.status === 'open' || q.status === 'sent_to_client',
    );

    const objectives = reqRows
      .filter(
        (r) =>
          r.human_review_status !== 'rejected' &&
          (r.extraction_status === 'explicitly_approved' || r.status === 'confirmed'),
      )
      .slice(0, 8)
      .map((r) => `${r.code}: ${r.title}`);

    const timelineMilestones: DynamicProjectBrief['timelineMilestones'] = [];
    if (activeVersion?.lockedAt) {
      timelineMilestones.push({
        date: activeVersion.lockedAt,
        kind: 'baseline_locked',
        title: `Scope Baseline v${activeVersion.versionNumber} (${activeVersion.label}) Locked`,
        status: 'approved',
      });
    }
    for (const del of deliverablesRes.items) {
      if (del.dueDate) {
        timelineMilestones.push({
          date: del.dueDate,
          kind: 'deliverable_due',
          title: `Deliverable: ${del.title}`,
          status: del.status ?? 'pending',
        });
      }
    }
    for (const item of actionItemsRes.items) {
      if (item.dueDate && item.status !== 'completed') {
        timelineMilestones.push({
          date: item.dueDate,
          kind: 'action_due',
          title: `Action: ${item.title}`,
          status: item.isOverdue ? 'overdue' : item.status,
        });
      }
    }
    if (project.expectedDeadline) {
      timelineMilestones.push({
        date: project.expectedDeadline,
        kind: 'target_end',
        title: 'Project Target Delivery Date',
        status: project.status,
      });
    }
    timelineMilestones.sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );

    const risksAndDependencies: DynamicProjectBrief['risksAndDependencies'] = [];
    for (const sc of openScopeChanges) {
      risksAndDependencies.push({
        source: 'scope_change',
        severity: sc.classification === 'contradiction' ? 'high' : 'medium',
        title: sc.title,
        detail: sc.contradictionDetails ?? sc.impactSummary ?? sc.proposedScopeText,
        certainty: sc.impactCertainty ?? 'unknown',
      });
    }
    for (const req of reqRows.filter((r) => r.status === 'contradictory')) {
      risksAndDependencies.push({
        source: 'requirement',
        severity: 'high',
        title: `${req.code}: ${req.title}`,
        detail: 'Flagged as contradictory during extraction or review.',
        certainty: 'measured',
      });
    }
    for (const del of deliverablesRes.items.filter((d) => d.status === 'blocked')) {
      risksAndDependencies.push({
        source: 'deliverable',
        severity: 'high',
        title: `Blocked Deliverable: ${del.title}`,
        detail: del.description ?? 'Deliverable is currently marked blocked.',
        certainty: 'measured',
      });
    }
    for (const act of overdueActionItems) {
      risksAndDependencies.push({
        source: 'action_item',
        severity: 'medium',
        title: `Overdue Action: ${act.title}`,
        detail: `Assigned to ${act.assigneeName ?? 'Unassigned'} (due ${act.dueDate}).`,
        certainty: 'measured',
      });
    }

    const overview = [
      `${project.name} for ${project.clientName} currently tracks ${reqRows.length} requirement(s)`,
      `(${approvedRequirements.length} client-approved, ${pendingRequirements.length} pending human review),`,
      `${decisionsRes.items.length} decision(s), ${deliverablesRes.items.length} deliverable(s),`,
      `and ${openActionItems.length} open action item(s).`,
      activeVersion
        ? `Active baseline: v${activeVersion.versionNumber} (${activeVersion.label}).`
        : 'No scope baseline has been locked yet.',
    ].join(' ');

    return {
      generatedAt: new Date().toISOString(),
      project: {
        id: project.id,
        name: project.name,
        clientName: project.clientName,
        status: project.status,
        priority: project.priority,
        description: project.description,
        targetEndDate: project.expectedDeadline,
        startDate: project.startDate,
      },
      executiveSummary: {
        overview,
        totalRequirements: reqRows.length,
        approvedRequirements: approvedRequirements.length,
        pendingRequirements: pendingRequirements.length,
        activeBaselineLabel: activeVersion
          ? `v${activeVersion.versionNumber} · ${activeVersion.label}`
          : null,
        activeBaselineLockedAt: activeVersion?.lockedAt ?? null,
        openScopeChanges: openScopeChanges.length,
        deliverablesCompleted: deliverablesCompleted.length,
        totalDeliverables: deliverablesRes.items.length,
        openActionItems: openActionItems.length,
        overdueActionItems: overdueActionItems.length,
        openClarifications: openClarifications.length,
      },
      objectives,
      approvedScope: {
        activeVersion,
        requirements: reqRows
          .filter((r) => r.human_review_status !== 'rejected')
          .map((r) => ({
            id: r.id,
            code: r.code,
            title: r.title,
            description: r.description,
            category: r.category,
            priority: r.extraction_status,
            clientApprovalStatus: r.client_approval_status,
            humanReviewStatus: r.human_review_status,
          })),
      },
      deliverables: deliverablesRes.items,
      decisions: decisionsRes.items.map((d) => ({
        id: d.id,
        title: d.title,
        rationale: d.rationale,
        lifecycleStatus: d.lifecycleStatus ?? 'proposed',
        decidedByLabel: d.decidedByLabel,
        decidedAt: d.decidedAt,
        evidenceQuote: d.evidenceQuote ?? null,
      })),
      clarifications,
      actionItems: actionItemsRes.items,
      timelineMilestones,
      risksAndDependencies,
      scopeChanges: changesRes.items,
      approvals,
    };
  }

  async listClarifications(
    actor: BriefActorContext,
    projectId: string,
  ): Promise<ClarificationQuestion[]> {
    const project = await this.projectRepo.findById(actor.organizationId, projectId);
    if (!project) {
      throw new DomainServiceError('PROJECT_NOT_FOUND', 'Project not found.', 404);
    }
    return this.clarificationRepo.listByProject(actor.organizationId, projectId);
  }

  async createClarification(
    actor: BriefActorContext,
    projectId: string,
    input: {
      question: string;
      context?: string | null;
      requirementId?: string | null;
      meetingId?: string | null;
    },
  ): Promise<ClarificationQuestion> {
    assertWriteAccess(actor.organizationRole);
    const project = await this.projectRepo.findById(actor.organizationId, projectId);
    if (!project) {
      throw new DomainServiceError('PROJECT_NOT_FOUND', 'Project not found.', 404);
    }
    return this.clarificationRepo.create({
      organizationId: actor.organizationId,
      projectId,
      actorUserId: actor.userId,
      ...input,
    });
  }

  async updateClarification(
    actor: BriefActorContext,
    projectId: string,
    input: {
      id: string;
      answer?: string | null;
      status?: ClarificationStatus;
    },
  ): Promise<ClarificationQuestion> {
    assertWriteAccess(actor.organizationRole);
    const updated = await this.clarificationRepo.update({
      organizationId: actor.organizationId,
      projectId,
      actorUserId: actor.userId,
      ...input,
    });
    if (!updated) {
      throw new DomainServiceError(
        'CLARIFICATION_NOT_FOUND',
        'Clarification question not found.',
        404,
      );
    }
    return updated;
  }
}
