import { GeminiMeetingSummaryProvider } from '@/lib/ai/gemini-meeting-summary-provider';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DomainServiceError } from '@/lib/utils/domain-api';
import { SupabaseActionItemRepository } from '@/repositories/action-items/action-item.repository';
import { SupabaseDecisionRepository } from '@/repositories/decisions/decision.repository';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import { SupabaseRequirementRepository } from '@/repositories/requirements/requirement.repository';
import {
  SupabaseScopeChangeRepository,
  SupabaseScopeVersionRepository,
} from '@/repositories/scope-versions/scope-version.repository';
import type {
  ActionItem,
  AiExtractionRun,
  Decision,
  OrgMemberRole,
  Requirement,
  ScopeChange,
} from '@/types';

export interface MeetingEvidenceTraceItem {
  id: string;
  sourceKind: 'requirement' | 'decision' | 'action_item';
  linkedTitle: string;
  linkedCode?: string | null;
  quote: string;
  speaker: string | null;
  timestampLabel: string | null;
  verificationStatus: string;
}

export interface MeetingIntelligenceData {
  meetingId: string;
  summary: string | null;
  hasActiveBaseline: boolean;
  activeBaselineLabel: string | null;
  runs: AiExtractionRun[];
  requirements: Requirement[];
  decisions: Decision[];
  actionItems: ActionItem[];
  scopeChanges: ScopeChange[];
  evidence: MeetingEvidenceTraceItem[];
  openQuestions: Array<{
    id: string;
    title: string;
    detail: string;
    source: 'requirement' | 'clarification';
    status: string;
  }>;
  risksAndDependencies: Array<{
    id: string;
    title: string;
    detail: string;
    severity: 'high' | 'medium';
    source: 'requirement' | 'scope_change';
  }>;
}

export interface MeetingIntelligenceActor {
  userId: string;
  organizationId: string;
  organizationRole: OrgMemberRole;
}

export class MeetingIntelligenceService {
  constructor(
    private readonly meetingRepo = new SupabaseMeetingRepository(),
    private readonly projectRepo = new SupabaseProjectRepository(),
    private readonly reqRepo = new SupabaseRequirementRepository(),
    private readonly decisionRepo = new SupabaseDecisionRepository(),
    private readonly actionRepo = new SupabaseActionItemRepository(),
    private readonly scopeChangeRepo = new SupabaseScopeChangeRepository(),
    private readonly scopeVersionRepo = new SupabaseScopeVersionRepository(),
  ) {}

  async getMeetingIntelligence(
    actor: MeetingIntelligenceActor,
    meetingId: string,
  ): Promise<MeetingIntelligenceData> {
    const meeting = await this.meetingRepo.findById(actor.organizationId, meetingId);
    if (!meeting) {
      throw new DomainServiceError('MEETING_NOT_FOUND', 'Meeting not found.', 404);
    }

    const project = await this.projectRepo.findById(
      actor.organizationId,
      meeting.projectId,
    );
    if (!project) {
      throw new DomainServiceError('PROJECT_NOT_FOUND', 'Project not found.', 404);
    }

    const supabase = await createSupabaseServerClient();

    const [
      runs,
      reqsRes,
      decisionsRes,
      actionsRes,
      scopeChangesRes,
      baseline,
      clarificationsRes,
    ] = await Promise.all([
      this.reqRepo.listExtractionRunsByMeeting(actor.organizationId, meeting.id),
      this.reqRepo.listPaginatedByOrganization(actor.organizationId, {
        projectId: meeting.projectId,
        meetingId: meeting.id,
        sortBy: 'newest',
        page: 1,
        pageSize: 100,
      }),
      this.decisionRepo.list({
        organizationId: actor.organizationId,
        projectId: meeting.projectId,
        page: 1,
        pageSize: 100,
      }),
      this.actionRepo.list({
        organizationId: actor.organizationId,
        projectId: meeting.projectId,
        page: 1,
        pageSize: 100,
      }),
      this.scopeChangeRepo.list({
        organizationId: actor.organizationId,
        projectId: meeting.projectId,
        page: 1,
        pageSize: 100,
      }),
      this.scopeVersionRepo.getActiveBaseline(actor.organizationId, meeting.projectId),
      supabase
        .from('clarification_questions')
        .select('*')
        .eq('organization_id', actor.organizationId)
        .eq('project_id', meeting.projectId)
        .eq('meeting_id', meeting.id)
        .is('deleted_at', null),
    ]);

    const requirements = reqsRes.items;
    const decisions = decisionsRes.items.filter((d) => d.meetingId === meeting.id);
    const actionItems = actionsRes.items.filter((a) => a.meetingId === meeting.id);
    const scopeChanges = scopeChangesRes.items.filter(
      (sc) => sc.sourceMeetingId === meeting.id,
    );

    const evidence: MeetingEvidenceTraceItem[] = [];
    for (const req of requirements) {
      for (const ev of req.evidence ?? []) {
        if (!ev.meetingId || ev.meetingId === meeting.id) {
          evidence.push({
            id: ev.id,
            sourceKind: 'requirement',
            linkedTitle: req.title,
            linkedCode: req.code,
            quote: ev.quote,
            speaker: ev.speaker ?? null,
            timestampLabel: ev.timestampLabel ?? null,
            verificationStatus: ev.verificationStatus ?? 'unverified',
          });
        }
      }
    }
    for (const dec of decisions) {
      if (dec.evidenceQuote) {
        evidence.push({
          id: `dec-${dec.id}`,
          sourceKind: 'decision',
          linkedTitle: dec.title,
          linkedCode: null,
          quote: dec.evidenceQuote,
          speaker: dec.speaker ?? dec.decidedByLabel ?? null,
          timestampLabel: dec.timestampLabel ?? null,
          verificationStatus: 'verified',
        });
      }
    }
    for (const act of actionItems) {
      if (act.sourceQuote) {
        evidence.push({
          id: `act-${act.id}`,
          sourceKind: 'action_item',
          linkedTitle: act.title,
          linkedCode: null,
          quote: act.sourceQuote,
          speaker: act.speaker ?? act.assigneeName ?? null,
          timestampLabel: act.timestampLabel ?? null,
          verificationStatus: 'verified',
        });
      }
    }

    const openQuestions: MeetingIntelligenceData['openQuestions'] = [];
    for (const req of requirements) {
      if (req.category === 'open_question' || req.status === 'unclear') {
        openQuestions.push({
          id: `req-${req.id}`,
          title: req.title,
          detail: req.description,
          source: 'requirement',
          status: req.status,
        });
      }
    }
    for (const cq of clarificationsRes.data ?? []) {
      openQuestions.push({
        id: `cq-${cq.id}`,
        title: cq.question,
        detail: cq.answer ?? cq.context ?? 'Awaiting stakeholder clarification.',
        source: 'clarification',
        status: cq.status,
      });
    }

    const risksAndDependencies: MeetingIntelligenceData['risksAndDependencies'] = [];
    for (const req of requirements) {
      if (req.status === 'contradictory' || req.category === 'dependency') {
        risksAndDependencies.push({
          id: `req-${req.id}`,
          title: `${req.code}: ${req.title}`,
          detail: req.contradictionSummary ?? req.description,
          severity: req.status === 'contradictory' ? 'high' : 'medium',
          source: 'requirement',
        });
      }
    }
    for (const sc of scopeChanges) {
      if (sc.classification === 'contradiction' || sc.dependencyImpact) {
        risksAndDependencies.push({
          id: `sc-${sc.id}`,
          title: sc.title,
          detail: sc.contradictionDetails ?? sc.dependencyImpact ?? sc.proposedScopeText,
          severity: sc.classification === 'contradiction' ? 'high' : 'medium',
          source: 'scope_change',
        });
      }
    }

    return {
      meetingId: meeting.id,
      summary: meeting.summary ?? null,
      hasActiveBaseline: Boolean(baseline),
      activeBaselineLabel: baseline
        ? `v${baseline.versionNumber} · ${baseline.label}`
        : null,
      runs,
      requirements,
      decisions,
      actionItems,
      scopeChanges,
      evidence,
      openQuestions,
      risksAndDependencies,
    };
  }

  async generateAndSaveSummary(
    actor: MeetingIntelligenceActor,
    meetingId: string,
  ): Promise<{ summary: string; keyTopics: string[]; model: string; latencyMs: number }> {
    if (actor.organizationRole === 'viewer') {
      throw new DomainServiceError(
        'FORBIDDEN',
        'Viewers have read-only access and cannot generate meeting summaries.',
        403,
      );
    }

    const meeting = await this.meetingRepo.findById(actor.organizationId, meetingId);
    if (!meeting) {
      throw new DomainServiceError('MEETING_NOT_FOUND', 'Meeting not found.', 404);
    }
    if (!meeting.transcriptText || meeting.transcriptText.trim().length < 20) {
      throw new DomainServiceError(
        'NO_TRANSCRIPT',
        'Add a transcript (minimum 20 characters) before generating an AI summary.',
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

    const provider = new GeminiMeetingSummaryProvider();
    const completion = await provider.summarizeTranscript({
      projectName: project.name,
      meetingTitle: meeting.title,
      transcriptText: meeting.transcriptText,
    });

    const formattedSummary =
      completion.parsed.keyTopics.length > 0
        ? `${completion.parsed.executiveSummary}\n\nKey topics: ${completion.parsed.keyTopics.join(' · ')}`
        : completion.parsed.executiveSummary;

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('meetings')
      .update({ summary: formattedSummary })
      .eq('organization_id', actor.organizationId)
      .eq('id', meeting.id)
      .is('deleted_at', null);

    if (error) {
      throw new Error(`Failed to save meeting summary: ${error.message}`);
    }

    return {
      summary: formattedSummary,
      keyTopics: completion.parsed.keyTopics,
      model: completion.model,
      latencyMs: completion.latencyMs,
    };
  }
}
