import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  AiExtractionRun,
  PaginatedRequirementsResult,
  Requirement,
  RequirementDashboardStats,
  RequirementEvidence,
  RequirementListQuery,
  RequirementReview,
  TranscriptSegment,
} from '@/types';
import type {
  ApprovalStatus,
  DbRow,
  DbUpdate,
  Json,
  ProjectMemberRole,
  RequirementExtractionStatus,
  RequirementReviewAction,
  RequirementStatus,
} from '@/types/database';
import type { ConsolidatedRequirement } from '@/services/requirements/requirement-deduplicator';

export interface RequirementProjectAccess {
  exists: boolean;
  projectOwnerId: string | null;
  projectCreatedBy: string | null;
  projectMemberRole: ProjectMemberRole | null;
}

export interface MeetingAnalysisSourceRecord {
  id: string;
  projectId: string;
  organizationId: string;
  title: string;
  processingStatus: string;
  transcriptText: string | null;
  parsedSegments: TranscriptSegment[];
}

export interface CreateExtractionRunInput {
  organizationId: string;
  projectId: string;
  meetingId: string;
  provider: string;
  model: string;
  promptVersion: string;
  inputHash: string;
  chunkCount: number;
  createdBy: string;
}

export interface UpdateExtractionRunInput {
  status?: 'pending' | 'processing' | 'completed' | 'failed';
  extractedCount?: number;
  deduplicatedCount?: number;
  usageMetadata?: Record<string, unknown>;
  errorCode?: string | null;
  errorMessage?: string | null;
  completedAt?: string | null;
}

export interface RequirementRepository {
  getProjectAccess(
    organizationId: string,
    projectId: string,
    userId: string,
  ): Promise<RequirementProjectAccess>;
  getMeetingForAnalysis(
    organizationId: string,
    meetingId: string,
  ): Promise<MeetingAnalysisSourceRecord | null>;
  listByProject(
    projectId: string,
    query?: RequirementListQuery,
    organizationId?: string,
  ): Promise<Requirement[]>;
  listPaginatedByOrganization(
    organizationId: string,
    query?: RequirementListQuery & { projectId?: string },
  ): Promise<PaginatedRequirementsResult>;
  getOrganizationStats(
    organizationId: string,
    projectId?: string,
  ): Promise<RequirementDashboardStats>;
  findById(requirementId: string, organizationId?: string): Promise<Requirement | null>;
  listEvidenceByRequirement(
    organizationId: string,
    requirementId: string,
  ): Promise<RequirementEvidence[]>;
  listExtractionRunsByMeeting(
    organizationId: string,
    meetingId: string,
  ): Promise<AiExtractionRun[]>;
  findLatestCompletedRunByHash(
    organizationId: string,
    meetingId: string,
    inputHash: string,
  ): Promise<AiExtractionRun | null>;
  findActiveProcessingRun(
    organizationId: string,
    meetingId: string,
  ): Promise<AiExtractionRun | null>;
  createExtractionRun(input: CreateExtractionRunInput): Promise<AiExtractionRun>;
  updateExtractionRun(
    organizationId: string,
    runId: string,
    patch: UpdateExtractionRunInput,
  ): Promise<AiExtractionRun>;
  persistExtractedBatch(params: {
    organizationId: string;
    projectId: string;
    meetingId: string;
    extractionRunId: string;
    actorUserId: string;
    items: ConsolidatedRequirement[];
  }): Promise<Requirement[]>;
  updateRequirement(params: {
    organizationId: string;
    requirementId: string;
    actorUserId: string;
    title?: string;
    description?: string;
    category?: string;
    reviewNotes?: string | null;
  }): Promise<Requirement>;
  recordReview(params: {
    organizationId: string;
    requirementId: string;
    reviewerUserId: string;
    action: RequirementReviewAction;
    newHumanReviewStatus: ApprovalStatus;
    newStatus: RequirementStatus;
    reviewNotes?: string | null;
    editedDescription?: string;
  }): Promise<Requirement>;
}

function sanitizePostgrestSearch(term: string): string {
  return term.replace(/[,()%_*\\]/g, ' ').trim();
}

function mapEvidenceRow(
  row: DbRow<'requirement_evidence'>,
  meetingTitleMap?: Map<string, string>,
): RequirementEvidence {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    requirementId: row.requirement_id,
    meetingId: row.meeting_id,
    meetingTitle: row.meeting_id ? (meetingTitleMap?.get(row.meeting_id) ?? null) : null,
    extractionRunId: row.extraction_run_id,
    quote: row.quote,
    speaker: row.speaker,
    timestampLabel: row.timestamp_label,
    sourceReference: row.source_reference,
    segmentId: row.segment_id,
    verificationStatus: row.verification_status,
    evidenceRole: row.evidence_role,
    chunkIndex: row.chunk_index,
    createdAt: row.created_at,
  };
}

function mapReviewRow(
  row: DbRow<'requirement_reviews'>,
  profileMap: Map<string, { full_name: string | null; email: string }>,
): RequirementReview {
  const reviewer = row.reviewer_user_id
    ? profileMap.get(row.reviewer_user_id)
    : undefined;
  return {
    id: row.id,
    requirementId: row.requirement_id,
    reviewerUserId: row.reviewer_user_id,
    reviewerName: reviewer?.full_name ?? null,
    reviewerEmail: reviewer?.email ?? null,
    action: row.action,
    previousHumanReviewStatus: row.previous_human_review_status,
    newHumanReviewStatus: row.new_human_review_status,
    previousDescription: row.previous_description,
    newDescription: row.new_description,
    reviewNotes: row.review_notes,
    createdAt: row.created_at,
  };
}

function mapRunRow(row: DbRow<'ai_extraction_runs'>): AiExtractionRun {
  const usageObj =
    row.usage_metadata &&
    typeof row.usage_metadata === 'object' &&
    !Array.isArray(row.usage_metadata)
      ? (row.usage_metadata as Record<string, unknown>)
      : {};
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    meetingId: row.meeting_id,
    provider: row.provider,
    model: row.model,
    promptVersion: row.prompt_version,
    status: row.status,
    inputHash: row.input_hash,
    chunkCount: row.chunk_count,
    extractedCount: row.extracted_count,
    deduplicatedCount: row.deduplicated_count,
    usageMetadata: {
      promptTokens:
        typeof usageObj.promptTokens === 'number' ? usageObj.promptTokens : undefined,
      completionTokens:
        typeof usageObj.completionTokens === 'number'
          ? usageObj.completionTokens
          : undefined,
      totalTokens:
        typeof usageObj.totalTokens === 'number' ? usageObj.totalTokens : undefined,
      latencyMs: typeof usageObj.latencyMs === 'number' ? usageObj.latencyMs : undefined,
    },
    errorCode: row.error_code,
    errorMessage: row.error_message,
    startedAt: row.started_at,
    completedAt: row.completed_at,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapRequirementRow(
  row: DbRow<'requirements'>,
  options?: {
    evidence?: RequirementEvidence[];
    reviews?: RequirementReview[];
    profileMap?: Map<string, { full_name: string | null; email: string }>;
    meetingTitleMap?: Map<string, string>;
  },
): Requirement {
  const reviewer = row.reviewed_by
    ? options?.profileMap?.get(row.reviewed_by)
    : undefined;
  const payloadObj =
    row.original_ai_payload &&
    typeof row.original_ai_payload === 'object' &&
    !Array.isArray(row.original_ai_payload)
      ? (row.original_ai_payload as Record<string, unknown>)
      : {};
  const evidence = options?.evidence ?? [];

  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    sourceMeetingId: row.source_meeting_id,
    sourceMeetingTitle: row.source_meeting_id
      ? (options?.meetingTitleMap?.get(row.source_meeting_id) ?? null)
      : null,
    extractionRunId: row.extraction_run_id,
    code: row.code,
    title: row.title,
    description: row.description,
    category: row.category,
    status: row.status,
    extractionStatus: row.extraction_status,
    aiConfidence: row.ai_confidence === null ? null : Number(row.ai_confidence),
    evidenceAvailability: row.evidence_availability,
    humanReviewStatus: row.human_review_status,
    clientApprovalStatus: row.client_approval_status,
    originalAiTitle: row.original_ai_title,
    originalAiDescription: row.original_ai_description,
    originalAiPayload: payloadObj,
    dedupeKey: row.dedupe_key,
    contradictionSummary: row.contradiction_summary,
    reviewNotes: row.review_notes,
    reviewedBy: row.reviewed_by,
    reviewedByName: reviewer?.full_name ?? null,
    reviewedByEmail: reviewer?.email ?? null,
    reviewedAt: row.reviewed_at,
    evidenceCount: evidence.length,
    evidence,
    reviews: options?.reviews,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function computeStatsFromRows(
  rows: Array<{
    status: RequirementStatus;
    human_review_status: ApprovalStatus;
    extraction_status?: RequirementExtractionStatus;
  }>,
): RequirementDashboardStats {
  let pendingReview = 0;
  let confirmed = 0;
  let rejected = 0;
  let unclear = 0;
  let contradictory = 0;

  for (const row of rows) {
    if (
      row.human_review_status === 'pending_review' ||
      row.human_review_status === 'draft'
    ) {
      pendingReview += 1;
    }
    if (row.human_review_status === 'approved') {
      confirmed += 1;
    }
    if (row.human_review_status === 'rejected') {
      rejected += 1;
    }
    if (row.status === 'unclear') {
      unclear += 1;
    }
    if (row.status === 'contradictory' || row.extraction_status === 'contradictory') {
      contradictory += 1;
    }
  }

  return {
    total: rows.length,
    pendingReview,
    confirmed,
    rejected,
    unclear,
    contradictory,
  };
}

export class SupabaseRequirementRepository implements RequirementRepository {
  private async fetchProfileMap(
    userIds: string[],
  ): Promise<Map<string, { full_name: string | null; email: string }>> {
    const unique = Array.from(new Set(userIds.filter(Boolean)));
    const map = new Map<string, { full_name: string | null; email: string }>();
    if (unique.length === 0) return map;

    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .in('id', unique);

    for (const p of data ?? []) {
      map.set(p.id, { full_name: p.full_name, email: p.email });
    }
    return map;
  }

  private async fetchMeetingTitleMap(meetingIds: string[]): Promise<Map<string, string>> {
    const unique = Array.from(new Set(meetingIds.filter(Boolean)));
    const map = new Map<string, string>();
    if (unique.length === 0) return map;

    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from('meetings').select('id, title').in('id', unique);

    for (const m of data ?? []) {
      map.set(m.id, m.title);
    }
    return map;
  }

  async getProjectAccess(
    organizationId: string,
    projectId: string,
    userId: string,
  ): Promise<RequirementProjectAccess> {
    const supabase = await createSupabaseServerClient();
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('id, owner_user_id, created_by')
      .eq('organization_id', organizationId)
      .eq('id', projectId)
      .is('deleted_at', null)
      .maybeSingle();

    if (projectError) throw new Error(projectError.message);
    if (!project) {
      return {
        exists: false,
        projectOwnerId: null,
        projectCreatedBy: null,
        projectMemberRole: null,
      };
    }

    const { data: member, error: memberError } = await supabase
      .from('project_members')
      .select('role')
      .eq('project_id', projectId)
      .eq('user_id', userId)
      .maybeSingle();

    if (memberError) throw new Error(memberError.message);

    return {
      exists: true,
      projectOwnerId: project.owner_user_id,
      projectCreatedBy: project.created_by,
      projectMemberRole: member?.role ?? null,
    };
  }

  async getMeetingForAnalysis(
    organizationId: string,
    meetingId: string,
  ): Promise<MeetingAnalysisSourceRecord | null> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('meetings')
      .select(
        'id, project_id, organization_id, title, processing_status, status, transcript_text, parsed_segments',
      )
      .eq('organization_id', organizationId)
      .eq('id', meetingId)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    const segments = Array.isArray(data.parsed_segments)
      ? (data.parsed_segments as unknown[]).filter(
          (s): s is TranscriptSegment =>
            Boolean(s) &&
            typeof s === 'object' &&
            typeof (s as Record<string, unknown>).text === 'string',
        )
      : [];

    return {
      id: data.id,
      projectId: data.project_id,
      organizationId: data.organization_id,
      title: data.title,
      processingStatus: data.processing_status ?? data.status,
      transcriptText: data.transcript_text,
      parsedSegments: segments,
    };
  }

  async listByProject(
    projectId: string,
    query: RequirementListQuery = {},
    organizationId?: string,
  ): Promise<Requirement[]> {
    const supabase = await createSupabaseServerClient();
    let builder = supabase
      .from('requirements')
      .select('*')
      .eq('project_id', projectId)
      .is('deleted_at', null)
      .order('code', { ascending: true });

    if (organizationId) {
      builder = builder.eq('organization_id', organizationId);
    }
    if (query.meetingId) {
      builder = builder.eq('source_meeting_id', query.meetingId);
    }

    const { data, error } = await builder;
    if (error) throw new Error(error.message);

    const rows = data ?? [];
    if (rows.length === 0) return [];

    const reqIds = rows.map((r) => r.id);
    const { data: evRows, error: evError } = await supabase
      .from('requirement_evidence')
      .select('*')
      .in('requirement_id', reqIds)
      .order('created_at', { ascending: true });

    if (evError) throw new Error(evError.message);

    const meetingTitleMap = await this.fetchMeetingTitleMap(
      rows.map((r) => r.source_meeting_id).filter((id): id is string => Boolean(id)),
    );
    const profileMap = await this.fetchProfileMap(
      rows.map((r) => r.reviewed_by).filter((id): id is string => Boolean(id)),
    );

    const evByReq = new Map<string, RequirementEvidence[]>();
    for (const ev of evRows ?? []) {
      const list = evByReq.get(ev.requirement_id) ?? [];
      list.push(mapEvidenceRow(ev, meetingTitleMap));
      evByReq.set(ev.requirement_id, list);
    }

    return rows.map((row) =>
      mapRequirementRow(row, {
        evidence: evByReq.get(row.id) ?? [],
        profileMap,
        meetingTitleMap,
      }),
    );
  }

  async listPaginatedByOrganization(
    organizationId: string,
    query: RequirementListQuery & { projectId?: string } = {},
  ): Promise<PaginatedRequirementsResult> {
    const supabase = await createSupabaseServerClient();
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 25));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let builder = supabase
      .from('requirements')
      .select('*', { count: 'exact' })
      .eq('organization_id', organizationId)
      .is('deleted_at', null);

    if (query.projectId) {
      builder = builder.eq('project_id', query.projectId);
    }
    if (query.category && query.category !== 'all') {
      builder = builder.eq('category', query.category);
    }
    if (query.reviewStatus && query.reviewStatus !== 'all') {
      builder = builder.eq('human_review_status', query.reviewStatus);
    }
    if (query.extractionStatus && query.extractionStatus !== 'all') {
      builder = builder.eq('extraction_status', query.extractionStatus);
    }
    if (query.meetingId) {
      builder = builder.eq('source_meeting_id', query.meetingId);
    }

    const searchClean = query.search ? sanitizePostgrestSearch(query.search) : '';
    if (searchClean) {
      builder = builder.or(
        `code.ilike.%${searchClean}%,title.ilike.%${searchClean}%,description.ilike.%${searchClean}%`,
      );
    }

    switch (query.sortBy) {
      case 'confidence_desc':
        builder = builder.order('ai_confidence', {
          ascending: false,
          nullsFirst: false,
        });
        break;
      case 'code_asc':
        builder = builder.order('code', { ascending: true });
        break;
      case 'review_status':
        builder = builder
          .order('human_review_status', { ascending: true })
          .order('updated_at', { ascending: false });
        break;
      default:
        builder = builder.order('created_at', { ascending: false });
    }

    const [{ data, count, error }, stats] = await Promise.all([
      builder.range(from, to),
      this.getOrganizationStats(organizationId, query.projectId),
    ]);

    if (error) throw new Error(error.message);

    const rows = data ?? [];
    const reqIds = rows.map((r) => r.id);
    const evByReq = new Map<string, RequirementEvidence[]>();
    const meetingIds = new Set<string>();
    const profileIds = new Set<string>();

    for (const r of rows) {
      if (r.source_meeting_id) meetingIds.add(r.source_meeting_id);
      if (r.reviewed_by) profileIds.add(r.reviewed_by);
    }

    if (reqIds.length > 0) {
      const { data: evRows, error: evError } = await supabase
        .from('requirement_evidence')
        .select('*')
        .in('requirement_id', reqIds)
        .order('created_at', { ascending: true });

      if (evError) throw new Error(evError.message);

      for (const ev of evRows ?? []) {
        if (ev.meeting_id) meetingIds.add(ev.meeting_id);
      }

      const meetingTitleMap = await this.fetchMeetingTitleMap(Array.from(meetingIds));
      for (const ev of evRows ?? []) {
        const list = evByReq.get(ev.requirement_id) ?? [];
        list.push(mapEvidenceRow(ev, meetingTitleMap));
        evByReq.set(ev.requirement_id, list);
      }

      const profileMap = await this.fetchProfileMap(Array.from(profileIds));
      const total = count ?? rows.length;
      return {
        items: rows.map((row) =>
          mapRequirementRow(row, {
            evidence: evByReq.get(row.id) ?? [],
            profileMap,
            meetingTitleMap,
          }),
        ),
        total,
        page,
        pageSize,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
        stats,
      };
    }

    const total = count ?? 0;
    return {
      items: [],
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      stats,
    };
  }

  async getOrganizationStats(
    organizationId: string,
    projectId?: string,
  ): Promise<RequirementDashboardStats> {
    const supabase = await createSupabaseServerClient();
    let builder = supabase
      .from('requirements')
      .select('status, human_review_status, extraction_status')
      .eq('organization_id', organizationId)
      .is('deleted_at', null);

    if (projectId) {
      builder = builder.eq('project_id', projectId);
    }

    const { data, error } = await builder;
    if (error) throw new Error(error.message);

    return computeStatsFromRows(data ?? []);
  }

  async findById(
    requirementId: string,
    organizationId?: string,
  ): Promise<Requirement | null> {
    const supabase = await createSupabaseServerClient();
    let builder = supabase
      .from('requirements')
      .select('*')
      .eq('id', requirementId)
      .is('deleted_at', null);

    if (organizationId) {
      builder = builder.eq('organization_id', organizationId);
    }

    const { data, error } = await builder.maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;

    const [{ data: evRows, error: evError }, { data: revRows, error: revError }] =
      await Promise.all([
        supabase
          .from('requirement_evidence')
          .select('*')
          .eq('requirement_id', requirementId)
          .order('created_at', { ascending: true }),
        supabase
          .from('requirement_reviews')
          .select('*')
          .eq('requirement_id', requirementId)
          .order('created_at', { ascending: false }),
      ]);

    if (evError) throw new Error(evError.message);
    if (revError) throw new Error(revError.message);

    const meetingIds = [
      ...(data.source_meeting_id ? [data.source_meeting_id] : []),
      ...(evRows ?? [])
        .map((e) => e.meeting_id)
        .filter((id): id is string => Boolean(id)),
    ];
    const profileIds = [
      ...(data.reviewed_by ? [data.reviewed_by] : []),
      ...(revRows ?? [])
        .map((r) => r.reviewer_user_id)
        .filter((id): id is string => Boolean(id)),
    ];

    const [meetingTitleMap, profileMap] = await Promise.all([
      this.fetchMeetingTitleMap(meetingIds),
      this.fetchProfileMap(profileIds),
    ]);

    return mapRequirementRow(data, {
      evidence: (evRows ?? []).map((e) => mapEvidenceRow(e, meetingTitleMap)),
      reviews: (revRows ?? []).map((r) => mapReviewRow(r, profileMap)),
      profileMap,
      meetingTitleMap,
    });
  }

  async listEvidenceByRequirement(
    organizationId: string,
    requirementId: string,
  ): Promise<RequirementEvidence[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('requirement_evidence')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('requirement_id', requirementId)
      .order('created_at', { ascending: true });

    if (error) throw new Error(error.message);

    const meetingIds = (data ?? [])
      .map((e) => e.meeting_id)
      .filter((id): id is string => Boolean(id));
    const meetingTitleMap = await this.fetchMeetingTitleMap(meetingIds);
    return (data ?? []).map((row) => mapEvidenceRow(row, meetingTitleMap));
  }

  async listExtractionRunsByMeeting(
    organizationId: string,
    meetingId: string,
  ): Promise<AiExtractionRun[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('ai_extraction_runs')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('meeting_id', meetingId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapRunRow);
  }

  async findLatestCompletedRunByHash(
    organizationId: string,
    meetingId: string,
    inputHash: string,
  ): Promise<AiExtractionRun | null> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('ai_extraction_runs')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('meeting_id', meetingId)
      .eq('input_hash', inputHash)
      .eq('status', 'completed')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data ? mapRunRow(data) : null;
  }

  async findActiveProcessingRun(
    organizationId: string,
    meetingId: string,
  ): Promise<AiExtractionRun | null> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('ai_extraction_runs')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('meeting_id', meetingId)
      .eq('status', 'processing')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data ? mapRunRow(data) : null;
  }

  async createExtractionRun(input: CreateExtractionRunInput): Promise<AiExtractionRun> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('ai_extraction_runs')
      .insert({
        organization_id: input.organizationId,
        project_id: input.projectId,
        meeting_id: input.meetingId,
        provider: input.provider,
        model: input.model,
        prompt_version: input.promptVersion,
        status: 'processing',
        input_hash: input.inputHash,
        chunk_count: input.chunkCount,
        created_by: input.createdBy,
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapRunRow(data);
  }

  async updateExtractionRun(
    organizationId: string,
    runId: string,
    patch: UpdateExtractionRunInput,
  ): Promise<AiExtractionRun> {
    const supabase = await createSupabaseServerClient();
    const dbPatch: DbUpdate<'ai_extraction_runs'> = {};

    if (patch.status !== undefined) dbPatch.status = patch.status;
    if (patch.extractedCount !== undefined) {
      dbPatch.extracted_count = patch.extractedCount;
    }
    if (patch.deduplicatedCount !== undefined) {
      dbPatch.deduplicated_count = patch.deduplicatedCount;
    }
    if (patch.usageMetadata !== undefined) {
      dbPatch.usage_metadata = patch.usageMetadata as Json;
    }
    if (patch.errorCode !== undefined) dbPatch.error_code = patch.errorCode;
    if (patch.errorMessage !== undefined) dbPatch.error_message = patch.errorMessage;
    if (patch.completedAt !== undefined) dbPatch.completed_at = patch.completedAt;

    const { data, error } = await supabase
      .from('ai_extraction_runs')
      .update(dbPatch)
      .eq('organization_id', organizationId)
      .eq('id', runId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapRunRow(data);
  }

  async persistExtractedBatch(params: {
    organizationId: string;
    projectId: string;
    meetingId: string;
    extractionRunId: string;
    actorUserId: string;
    items: ConsolidatedRequirement[];
  }): Promise<Requirement[]> {
    const supabase = await createSupabaseServerClient();

    // Load existing active project requirements to prevent duplicate entries & preserve history
    const { data: existingRows, error: existingError } = await supabase
      .from('requirements')
      .select('*')
      .eq('organization_id', params.organizationId)
      .eq('project_id', params.projectId)
      .is('deleted_at', null);

    if (existingError) throw new Error(existingError.message);

    const existingByDedupe = new Map<string, DbRow<'requirements'>>();
    let maxCodeNum = 0;

    for (const row of existingRows ?? []) {
      if (row.dedupe_key) existingByDedupe.set(row.dedupe_key, row);
      const match = row.code.match(/^REQ-(\d+)$/i);
      if (match?.[1]) {
        const parsedNum = Number.parseInt(match[1], 10);
        if (parsedNum > maxCodeNum) maxCodeNum = parsedNum;
      }
    }

    const persistedIds: string[] = [];

    for (const item of params.items) {
      const existing = existingByDedupe.get(item.dedupeKey);
      let targetRequirementId: string;

      if (existing) {
        targetRequirementId = existing.id;

        const existingConflicts =
          (existing.extraction_status === 'explicitly_approved' ||
            existing.extraction_status === 'requested' ||
            existing.extraction_status === 'proposed') &&
          item.extractionStatus === 'rejected';
        const incomingConflicts =
          existing.extraction_status === 'rejected' &&
          (item.extractionStatus === 'explicitly_approved' ||
            item.extractionStatus === 'requested' ||
            item.extractionStatus === 'proposed');

        if (
          existingConflicts ||
          incomingConflicts ||
          item.extractionStatus === 'contradictory'
        ) {
          const { error: updateErr } = await supabase
            .from('requirements')
            .update({
              extraction_status: 'contradictory',
              status: 'contradictory',
              human_review_status: 'pending_review',
              contradiction_summary:
                item.contradictionSummary ??
                existing.contradiction_summary ??
                'Conflicting requirement statements observed across meetings.',
              extraction_run_id: params.extractionRunId,
            })
            .eq('organization_id', params.organizationId)
            .eq('id', existing.id);

          if (updateErr) throw new Error(updateErr.message);
        }
      } else {
        let inserted: DbRow<'requirements'> | null = null;

        for (let attempt = 0; attempt < 3; attempt += 1) {
          maxCodeNum += 1;
          const code = `REQ-${String(maxCodeNum).padStart(3, '0')}`;

          const { data: attemptRow, error: insertErr } = await supabase
            .from('requirements')
            .insert({
              organization_id: params.organizationId,
              project_id: params.projectId,
              source_meeting_id: params.meetingId,
              extraction_run_id: params.extractionRunId,
              code,
              title: item.title,
              description: item.description,
              category: item.category,
              status: item.status,
              extraction_status: item.extractionStatus,
              ai_confidence: item.aiConfidence,
              evidence_availability: item.evidenceAvailability,
              human_review_status: 'pending_review',
              client_approval_status: 'draft',
              original_ai_title: item.title,
              original_ai_description: item.description,
              original_ai_payload: item.originalAiPayload as Json,
              dedupe_key: item.dedupeKey,
              contradiction_summary: item.contradictionSummary,
              created_by: params.actorUserId,
            })
            .select('*')
            .single();

          if (!insertErr && attemptRow) {
            inserted = attemptRow;
            break;
          }

          if (insertErr?.code === '23505') {
            // Check if a concurrent run inserted the same dedupe_key
            const { data: concurrentRow } = await supabase
              .from('requirements')
              .select('*')
              .eq('organization_id', params.organizationId)
              .eq('project_id', params.projectId)
              .eq('dedupe_key', item.dedupeKey)
              .is('deleted_at', null)
              .maybeSingle();

            if (concurrentRow) {
              inserted = concurrentRow;
              break;
            }
            // Otherwise retry with next REQ-NNN code
            continue;
          }

          throw new Error(
            insertErr?.message ?? 'Failed to insert extracted requirement.',
          );
        }

        if (!inserted) {
          throw new Error('Failed to allocate unique requirement code after retries.');
        }

        targetRequirementId = inserted.id;
        existingByDedupe.set(item.dedupeKey, inserted);
      }

      persistedIds.push(targetRequirementId);

      // Persist verified evidence quotes without duplicating identical quote hashes
      if (item.evidence.length > 0) {
        const { data: existingEvRows } = await supabase
          .from('requirement_evidence')
          .select('quote, meeting_id')
          .eq('requirement_id', targetRequirementId);

        const existingKeys = new Set(
          (existingEvRows ?? []).map(
            (e) => `${e.meeting_id ?? 'none'}::${e.quote.trim().toLowerCase()}`,
          ),
        );

        const newEvidenceRows = item.evidence
          .filter(
            (ev) =>
              !existingKeys.has(`${params.meetingId}::${ev.quote.trim().toLowerCase()}`),
          )
          .map((ev) => ({
            organization_id: params.organizationId,
            project_id: params.projectId,
            requirement_id: targetRequirementId,
            meeting_id: params.meetingId,
            extraction_run_id: params.extractionRunId,
            quote: ev.quote,
            speaker: ev.speaker,
            timestamp_label: ev.timestampLabel,
            source_reference: ev.segmentId ? `segment:${ev.segmentId}` : null,
            segment_id: ev.segmentId,
            verification_status: ev.verificationStatus,
            evidence_role: ev.evidenceRole,
            chunk_index: ev.chunkIndex,
          }));

        if (newEvidenceRows.length > 0) {
          const { error: evInsertErr } = await supabase
            .from('requirement_evidence')
            .insert(newEvidenceRows);

          if (evInsertErr && evInsertErr.code !== '23505') {
            throw new Error(evInsertErr.message);
          }
        }
      }
    }

    if (persistedIds.length === 0) return [];

    const uniqueIds = Array.from(new Set(persistedIds));
    const hydrated: Requirement[] = [];
    for (const reqId of uniqueIds) {
      const full = await this.findById(reqId, params.organizationId);
      if (full) hydrated.push(full);
    }
    return hydrated;
  }

  async updateRequirement(params: {
    organizationId: string;
    requirementId: string;
    actorUserId: string;
    title?: string;
    description?: string;
    category?: string;
    reviewNotes?: string | null;
  }): Promise<Requirement> {
    const supabase = await createSupabaseServerClient();
    const { data: existing, error: fetchErr } = await supabase
      .from('requirements')
      .select('*')
      .eq('organization_id', params.organizationId)
      .eq('id', params.requirementId)
      .is('deleted_at', null)
      .maybeSingle();

    if (fetchErr) throw new Error(fetchErr.message);
    if (!existing) throw new Error('Requirement not found.');

    const dbPatch: DbUpdate<'requirements'> = {};
    if (params.title !== undefined) dbPatch.title = params.title;
    if (params.description !== undefined) dbPatch.description = params.description;
    if (params.category !== undefined) dbPatch.category = params.category;
    if (params.reviewNotes !== undefined) dbPatch.review_notes = params.reviewNotes;

    const { error: updateErr } = await supabase
      .from('requirements')
      .update(dbPatch)
      .eq('organization_id', params.organizationId)
      .eq('id', params.requirementId);

    if (updateErr) throw new Error(updateErr.message);

    if (params.description !== undefined && params.description !== existing.description) {
      const { error: auditErr } = await supabase.from('requirement_reviews').insert({
        organization_id: existing.organization_id,
        project_id: existing.project_id,
        requirement_id: existing.id,
        reviewer_user_id: params.actorUserId,
        action: 'edit_description',
        previous_human_review_status: existing.human_review_status,
        new_human_review_status: existing.human_review_status,
        previous_description: existing.description,
        new_description: params.description,
        review_notes: params.reviewNotes ?? null,
      });

      if (auditErr) throw new Error(auditErr.message);
    }

    const updated = await this.findById(params.requirementId, params.organizationId);
    if (!updated) throw new Error('Requirement missing after update.');
    return updated;
  }

  async recordReview(params: {
    organizationId: string;
    requirementId: string;
    reviewerUserId: string;
    action: RequirementReviewAction;
    newHumanReviewStatus: ApprovalStatus;
    newStatus: RequirementStatus;
    reviewNotes?: string | null;
    editedDescription?: string;
  }): Promise<Requirement> {
    const supabase = await createSupabaseServerClient();
    const { data: existing, error: fetchErr } = await supabase
      .from('requirements')
      .select('*')
      .eq('organization_id', params.organizationId)
      .eq('id', params.requirementId)
      .is('deleted_at', null)
      .maybeSingle();

    if (fetchErr) throw new Error(fetchErr.message);
    if (!existing) throw new Error('Requirement not found.');

    const nowIso = new Date().toISOString();
    const dbPatch: DbUpdate<'requirements'> = {
      human_review_status: params.newHumanReviewStatus,
      status: params.newStatus,
      reviewed_by: params.reviewerUserId,
      reviewed_at: nowIso,
    };

    if (params.reviewNotes !== undefined) {
      dbPatch.review_notes = params.reviewNotes;
    }
    if (params.editedDescription !== undefined) {
      dbPatch.description = params.editedDescription;
    }

    const { error: updateErr } = await supabase
      .from('requirements')
      .update(dbPatch)
      .eq('organization_id', params.organizationId)
      .eq('id', params.requirementId);

    if (updateErr) throw new Error(updateErr.message);

    const { error: auditErr } = await supabase.from('requirement_reviews').insert({
      organization_id: existing.organization_id,
      project_id: existing.project_id,
      requirement_id: existing.id,
      reviewer_user_id: params.reviewerUserId,
      action: params.action,
      previous_human_review_status: existing.human_review_status,
      new_human_review_status: params.newHumanReviewStatus,
      previous_description:
        params.editedDescription !== undefined ? existing.description : null,
      new_description: params.editedDescription ?? null,
      review_notes: params.reviewNotes ?? null,
    });

    if (auditErr) throw new Error(auditErr.message);

    const updated = await this.findById(params.requirementId, params.organizationId);
    if (!updated) throw new Error('Requirement missing after review update.');
    return updated;
  }
}
