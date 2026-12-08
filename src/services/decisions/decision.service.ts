import { GeminiDecisionProvider } from '@/lib/ai/gemini-decision-provider';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DomainServiceError } from '@/lib/utils/domain-api';
import { SupabaseDecisionRepository } from '@/repositories/decisions/decision.repository';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import type { DecisionLifecycleStatus, OrgMemberRole } from '@/types/database';
import type { Decision, DecisionDashboardStats } from '@/types/decision';

export interface DecisionActorContext {
  userId: string;
  organizationId: string;
  organizationRole: OrgMemberRole;
}

function assertWriteAccess(role: OrgMemberRole): void {
  if (role === 'viewer') {
    throw new DomainServiceError(
      'FORBIDDEN',
      'Viewers have read-only access and cannot modify decisions.',
      403,
    );
  }
}

function quoteExistsInSource(quote: string, sourceText: string): boolean {
  const norm = (s: string) => s.replace(/\s+/g, ' ').trim().toLowerCase();
  const nQuote = norm(quote);
  if (!nQuote) return false;
  return norm(sourceText).includes(nQuote);
}

export class DecisionService {
  constructor(
    private readonly decisionRepo = new SupabaseDecisionRepository(),
    private readonly projectRepo = new SupabaseProjectRepository(),
    private readonly meetingRepo = new SupabaseMeetingRepository(),
  ) {}

  async listDecisions(
    actor: DecisionActorContext,
    filters: {
      projectId?: string;
      lifecycleStatus?: DecisionLifecycleStatus;
      search?: string;
      page?: number;
      pageSize?: number;
    },
  ): Promise<{
    items: Decision[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    stats: DecisionDashboardStats;
  }> {
    if (filters.projectId) {
      const project = await this.projectRepo.findById(
        actor.organizationId,
        filters.projectId,
      );
      if (!project) {
        throw new DomainServiceError('PROJECT_NOT_FOUND', 'Project not found.', 404);
      }
    }

    return this.decisionRepo.list({
      organizationId: actor.organizationId,
      ...filters,
    });
  }

  async getDecision(actor: DecisionActorContext, decisionId: string): Promise<Decision> {
    const decision = await this.decisionRepo.findById(actor.organizationId, decisionId);
    if (!decision) {
      throw new DomainServiceError('DECISION_NOT_FOUND', 'Decision not found.', 404);
    }
    return decision;
  }

  async createDecision(
    actor: DecisionActorContext,
    projectId: string,
    input: {
      title: string;
      rationale: string;
      meetingId?: string | null;
      requirementId?: string | null;
      decidedByLabel?: string | null;
      decidedAt?: string;
      lifecycleStatus?: DecisionLifecycleStatus;
      evidenceQuote?: string | null;
      speaker?: string | null;
      timestampLabel?: string | null;
      supersedesDecisionId?: string | null;
    },
  ): Promise<Decision> {
    assertWriteAccess(actor.organizationRole);

    const project = await this.projectRepo.findById(actor.organizationId, projectId);
    if (!project) {
      throw new DomainServiceError('PROJECT_NOT_FOUND', 'Project not found.', 404);
    }

    return this.decisionRepo.create({
      organizationId: actor.organizationId,
      projectId,
      actorUserId: actor.userId,
      ...input,
    });
  }

  async updateDecision(
    actor: DecisionActorContext,
    decisionId: string,
    input: {
      title?: string;
      rationale?: string;
      lifecycleStatus?: DecisionLifecycleStatus;
      decidedByLabel?: string | null;
      requirementId?: string | null;
      meetingId?: string | null;
      evidenceQuote?: string | null;
      speaker?: string | null;
      timestampLabel?: string | null;
      supersedesDecisionId?: string | null;
      reviewNotes?: string | null;
    },
  ): Promise<Decision> {
    assertWriteAccess(actor.organizationRole);

    const updated = await this.decisionRepo.update({
      organizationId: actor.organizationId,
      decisionId,
      actorUserId: actor.userId,
      ...input,
    });

    if (!updated) {
      throw new DomainServiceError('DECISION_NOT_FOUND', 'Decision not found.', 404);
    }
    return updated;
  }

  async deleteDecision(actor: DecisionActorContext, decisionId: string): Promise<void> {
    assertWriteAccess(actor.organizationRole);
    const deleted = await this.decisionRepo.softDelete(actor.organizationId, decisionId);
    if (!deleted) {
      throw new DomainServiceError('DECISION_NOT_FOUND', 'Decision not found.', 404);
    }
  }

  async extractDecisions(
    actor: DecisionActorContext,
    projectId: string,
    options: { meetingId?: string | null; includeRequirements?: boolean },
  ): Promise<{
    created: Decision[];
    skippedDuplicates: number;
    model: string;
    latencyMs: number;
  }> {
    assertWriteAccess(actor.organizationRole);

    const project = await this.projectRepo.findById(actor.organizationId, projectId);
    if (!project) {
      throw new DomainServiceError('PROJECT_NOT_FOUND', 'Project not found.', 404);
    }

    let meetingTitle: string | null = null;
    let transcriptText: string | null = null;

    if (options.meetingId) {
      const meeting = await this.meetingRepo.findById(
        actor.organizationId,
        options.meetingId,
      );
      if (!meeting || meeting.projectId !== projectId) {
        throw new DomainServiceError(
          'MEETING_NOT_FOUND',
          'Meeting not found in project.',
          404,
        );
      }
      meetingTitle = meeting.title;
      transcriptText = meeting.transcriptText ?? null;
    }

    const supabase = await createSupabaseServerClient();
    const { data: reqRows } =
      options.includeRequirements !== false
        ? await supabase
            .from('requirements')
            .select('id, code, title, description, human_review_status')
            .eq('organization_id', actor.organizationId)
            .eq('project_id', projectId)
            .is('deleted_at', null)
            .order('code', { ascending: true })
            .limit(40)
        : { data: [] };

    const requirementsSummary = (reqRows ?? [])
      .map((r) => `[${r.code}] (${r.human_review_status}) ${r.title}: ${r.description}`)
      .join('\n');

    if (!transcriptText && !requirementsSummary) {
      throw new DomainServiceError(
        'NO_SOURCE_CONTENT',
        'Provide a meeting with a transcript or saved requirements before extracting decisions.',
        400,
      );
    }

    const combinedSource = [transcriptText ?? '', requirementsSummary].join('\n');
    const provider = new GeminiDecisionProvider();
    const completion = await provider.extractDecisions({
      projectName: project.name,
      meetingTitle,
      transcriptText,
      requirementsSummary,
    });

    const reqByCode = new Map(
      (reqRows ?? []).map((r) => [r.code.toUpperCase(), r.id] as const),
    );

    const groundedDecisions = completion.parsed.decisions
      .filter((item) => quoteExistsInSource(item.evidenceQuote, combinedSource))
      .map((item) => ({
        title: item.title,
        rationale: item.rationale,
        decidedByLabel: item.decidedByLabel,
        lifecycleStatus: item.proposedLifecycleStatus,
        evidenceQuote: item.evidenceQuote,
        speaker: item.speaker,
        timestampLabel: item.timestampLabel,
        requirementId: item.relatedRequirementCode
          ? (reqByCode.get(item.relatedRequirementCode.toUpperCase()) ?? null)
          : null,
        aiConfidence: item.confidence,
      }));

    const persisted = await this.decisionRepo.persistExtractedBatch({
      organizationId: actor.organizationId,
      projectId,
      meetingId: options.meetingId ?? null,
      actorUserId: actor.userId,
      decisions: groundedDecisions,
    });

    return {
      created: persisted.created,
      skippedDuplicates: persisted.skippedDuplicates,
      model: completion.model,
      latencyMs: completion.latencyMs,
    };
  }
}
