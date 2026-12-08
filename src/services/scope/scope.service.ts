import { GeminiScopeComparisonProvider } from '@/lib/ai/gemini-scope-provider';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DomainServiceError } from '@/lib/utils/domain-api';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import {
  SupabaseScopeChangeRepository,
  SupabaseScopeVersionRepository,
} from '@/repositories/scope-versions/scope-version.repository';
import type {
  ApprovalStatus,
  OrgMemberRole,
  ScopeChangeClassification,
} from '@/types/database';
import type {
  ScopeApproval,
  ScopeBaselineSnapshot,
  ScopeChange,
  ScopeVersion,
} from '@/types/scope';

export interface ScopeActorContext {
  userId: string;
  organizationId: string;
  organizationRole: OrgMemberRole;
}

function assertWriteAccess(role: OrgMemberRole): void {
  if (role === 'viewer') {
    throw new DomainServiceError(
      'FORBIDDEN',
      'Viewers have read-only access and cannot modify scope baselines or changes.',
      403,
    );
  }
}

export class ScopeService {
  constructor(
    private readonly versionRepo = new SupabaseScopeVersionRepository(),
    private readonly changeRepo = new SupabaseScopeChangeRepository(),
    private readonly projectRepo = new SupabaseProjectRepository(),
    private readonly meetingRepo = new SupabaseMeetingRepository(),
  ) {}

  async listProjectVersionsAndApprovals(
    actor: ScopeActorContext,
    projectId: string,
  ): Promise<{ versions: ScopeVersion[]; approvals: ScopeApproval[] }> {
    const project = await this.projectRepo.findById(actor.organizationId, projectId);
    if (!project) {
      throw new DomainServiceError('PROJECT_NOT_FOUND', 'Project not found.', 404);
    }

    const [versions, approvals] = await Promise.all([
      this.versionRepo.listByProject(actor.organizationId, projectId),
      this.versionRepo.listApprovalsByProject(actor.organizationId, projectId),
    ]);

    return { versions, approvals };
  }

  async lockBaseline(
    actor: ScopeActorContext,
    projectId: string,
    input: { label: string; approvalNotes?: string | null },
  ): Promise<ScopeVersion> {
    assertWriteAccess(actor.organizationRole);

    const project = await this.projectRepo.findById(actor.organizationId, projectId);
    if (!project) {
      throw new DomainServiceError('PROJECT_NOT_FOUND', 'Project not found.', 404);
    }

    const supabase = await createSupabaseServerClient();
    const [reqsRes, decisionsRes, deliverablesRes] = await Promise.all([
      supabase
        .from('requirements')
        .select(
          'id, code, title, description, category, extraction_status, status, human_review_status',
        )
        .eq('organization_id', actor.organizationId)
        .eq('project_id', projectId)
        .is('deleted_at', null)
        .neq('human_review_status', 'rejected')
        .order('code', { ascending: true }),
      supabase
        .from('decisions')
        .select('id, title, rationale, lifecycle_status, evidence_quote')
        .eq('organization_id', actor.organizationId)
        .eq('project_id', projectId)
        .is('deleted_at', null)
        .eq('lifecycle_status', 'accepted'),
      supabase
        .from('deliverables')
        .select('id, title, status, due_date')
        .eq('organization_id', actor.organizationId)
        .eq('project_id', projectId)
        .is('deleted_at', null),
    ]);

    const snapshot: ScopeBaselineSnapshot = {
      capturedAt: new Date().toISOString(),
      label: input.label,
      requirements: (reqsRes.data ?? []).map((r) => ({
        id: r.id,
        code: r.code,
        title: r.title,
        description: r.description,
        category: r.category,
        extractionStatus: r.extraction_status,
        status: r.status,
        humanReviewStatus: r.human_review_status,
      })),
      decisions: (decisionsRes.data ?? []).map((d) => ({
        id: d.id,
        title: d.title,
        rationale: d.rationale,
        lifecycleStatus: d.lifecycle_status,
        evidenceQuote: d.evidence_quote,
      })),
      deliverables: (deliverablesRes.data ?? []).map((del) => ({
        id: del.id,
        title: del.title,
        status: del.status,
        dueDate: del.due_date,
      })),
    };

    try {
      return await this.versionRepo.lockBaselineWithApproval({
        projectId,
        label: input.label,
        snapshot,
        approvalNotes: input.approvalNotes,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to lock baseline.';
      if (message.toLowerCase().includes('only project admins')) {
        throw new DomainServiceError('FORBIDDEN', message, 403);
      }
      throw err;
    }
  }

  async listScopeChanges(
    actor: ScopeActorContext,
    filters: {
      projectId?: string;
      reviewStatus?: ApprovalStatus;
      classification?: ScopeChangeClassification;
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

    return this.changeRepo.list({
      organizationId: actor.organizationId,
      ...filters,
    });
  }

  async analyzeScopeAgainstBaseline(
    actor: ScopeActorContext,
    input: {
      projectId: string;
      meetingId?: string | null;
      proposedRequestText?: string | null;
    },
  ): Promise<{
    created: ScopeChange[];
    skippedDuplicates: number;
    baselineVersion: ScopeVersion;
    model: string;
    latencyMs: number;
  }> {
    assertWriteAccess(actor.organizationRole);

    const project = await this.projectRepo.findById(
      actor.organizationId,
      input.projectId,
    );
    if (!project) {
      throw new DomainServiceError('PROJECT_NOT_FOUND', 'Project not found.', 404);
    }

    const baseline = await this.versionRepo.getActiveBaseline(
      actor.organizationId,
      input.projectId,
    );
    if (!baseline) {
      throw new DomainServiceError(
        'NO_ACTIVE_BASELINE',
        'Lock an approved Scope Baseline first before running scope change comparison.',
        400,
      );
    }

    let meetingTranscript = '';
    if (input.meetingId) {
      const meeting = await this.meetingRepo.findById(
        actor.organizationId,
        input.meetingId,
      );
      if (!meeting || meeting.projectId !== input.projectId) {
        throw new DomainServiceError(
          'MEETING_NOT_FOUND',
          'Meeting not found in project.',
          404,
        );
      }
      meetingTranscript = meeting.transcriptText
        ? `Meeting "${meeting.title}":\n${meeting.transcriptText}`
        : '';
    }

    const supabase = await createSupabaseServerClient();
    const [reqsRes, decisionsRes] = await Promise.all([
      supabase
        .from('requirements')
        .select('id, code, title, description, human_review_status, created_at')
        .eq('organization_id', actor.organizationId)
        .eq('project_id', input.projectId)
        .is('deleted_at', null)
        .order('code', { ascending: true }),
      supabase
        .from('decisions')
        .select('id, title, rationale, lifecycle_status')
        .eq('organization_id', actor.organizationId)
        .eq('project_id', input.projectId)
        .is('deleted_at', null)
        .in('lifecycle_status', ['accepted', 'rejected']),
    ]);

    const snapshot = baseline.snapshotJson as ScopeBaselineSnapshot;
    const baselineReqs = Array.isArray(snapshot?.requirements)
      ? snapshot.requirements
      : [];
    const baselineReqIds = new Set(baselineReqs.map((r) => r.id));

    const baselineSummary =
      baselineReqs.length > 0
        ? baselineReqs
            .map((r) => `[${r.code}] (${r.category}) ${r.title}: ${r.description}`)
            .join('\n')
        : 'Baseline has 0 requirements locked.';

    const unbaselinedReqs = (reqsRes.data ?? []).filter((r) => !baselineReqIds.has(r.id));
    const unbaselinedSummary =
      unbaselinedReqs.length > 0
        ? `New/Unbaselined Requirements:\n${unbaselinedReqs
            .map(
              (r) =>
                `[${r.code}] (${r.human_review_status}) ${r.title}: ${r.description}`,
            )
            .join('\n')}`
        : '';

    const decisionsSummary = (decisionsRes.data ?? [])
      .map((d) => `- (${d.lifecycle_status.toUpperCase()}) ${d.title}: ${d.rationale}`)
      .join('\n');

    const incomingSections = [
      input.proposedRequestText?.trim()
        ? `Client / Change Request Text:\n${input.proposedRequestText.trim()}`
        : '',
      meetingTranscript,
      unbaselinedSummary,
    ].filter(Boolean);

    if (incomingSections.length === 0) {
      throw new DomainServiceError(
        'NO_INCOMING_SCOPE',
        'Provide a change request, select a meeting transcript, or extract new requirements to compare against the baseline.',
        400,
      );
    }

    const incomingText = incomingSections.join('\n\n');
    const provider = new GeminiScopeComparisonProvider();
    const completion = await provider.compareAgainstBaseline({
      projectName: project.name,
      baselineLabel: `v${baseline.versionNumber} · ${baseline.label}`,
      baselineSummary,
      acceptedDecisionsSummary: decisionsSummary,
      incomingText,
    });

    const reqByCode = new Map(
      (reqsRes.data ?? []).map((r) => [r.code.toUpperCase(), r.id] as const),
    );

    const persisted = await this.changeRepo.createBatch({
      organizationId: actor.organizationId,
      projectId: input.projectId,
      baseVersionId: baseline.id,
      sourceMeetingId: input.meetingId ?? null,
      actorUserId: actor.userId,
      changes: completion.parsed.changes.map((c) => ({
        targetRequirementId: c.targetRequirementCode
          ? (reqByCode.get(c.targetRequirementCode.toUpperCase()) ?? null)
          : null,
        title: c.title,
        originalScopeText: c.originalScopeText,
        proposedScopeText: c.proposedScopeText,
        classification: c.classification,
        impactSummary: c.impactSummary,
        explanation: c.explanation,
        evidenceQuotes: c.evidenceQuotes,
        effortImpact: c.effortImpact,
        timelineImpact: c.timelineImpact,
        costImpact: c.costImpact,
        dependencyImpact: c.dependencyImpact,
        impactCertainty: c.impactCertainty,
        contradictionDetails: c.contradictionDetails,
        aiConfidence: c.confidence,
      })),
    });

    return {
      created: persisted.created,
      skippedDuplicates: persisted.skippedDuplicates,
      baselineVersion: baseline,
      model: completion.model,
      latencyMs: completion.latencyMs,
    };
  }

  async reviewScopeChange(
    actor: ScopeActorContext,
    changeId: string,
    input: { reviewStatus: ApprovalStatus; reviewNotes?: string | null },
  ): Promise<ScopeChange> {
    assertWriteAccess(actor.organizationRole);
    try {
      return await this.changeRepo.reviewChangeTx({
        changeId,
        reviewStatus: input.reviewStatus,
        reviewNotes: input.reviewNotes,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to review scope change.';
      const lower = msg.toLowerCase();
      if (lower.includes('not found')) {
        throw new DomainServiceError(
          'SCOPE_CHANGE_NOT_FOUND',
          'Scope change not found.',
          404,
        );
      }
      if (
        lower.includes('insufficient permission') ||
        lower.includes('only project leads')
      ) {
        throw new DomainServiceError('FORBIDDEN', msg, 403);
      }
      throw err;
    }
  }
}
