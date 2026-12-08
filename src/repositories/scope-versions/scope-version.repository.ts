import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  ApprovalStatus,
  DbRow,
  ImpactCertainty,
  Json,
  ScopeChangeClassification,
} from '@/lib/supabase/types';
import type {
  ScopeApproval,
  ScopeBaselineSnapshot,
  ScopeChange,
  ScopeChangeEvidenceQuote,
  ScopeVersion,
} from '@/types/scope';

type ScopeVersionRow = DbRow<'scope_versions'>;
type ScopeChangeRow = DbRow<'scope_changes'>;
type ScopeApprovalRow = DbRow<'scope_approvals'>;

function mapScopeVersionRow(row: ScopeVersionRow): ScopeVersion {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    versionNumber: row.version_number,
    label: row.label,
    isBaseline: row.is_baseline,
    approvalStatus: row.approval_status,
    snapshotJson:
      typeof row.snapshot_json === 'object' &&
      row.snapshot_json !== null &&
      !Array.isArray(row.snapshot_json)
        ? (row.snapshot_json as unknown as ScopeBaselineSnapshot)
        : {},
    createdBy: row.created_by,
    lockedAt: row.locked_at,
    createdAt: row.created_at,
  };
}

function mapEvidenceQuotes(raw: Json): ScopeChangeEvidenceQuote[] {
  if (!Array.isArray(raw)) return [];
  const out: ScopeChangeEvidenceQuote[] = [];
  for (const item of raw) {
    if (typeof item === 'object' && item !== null && 'quote' in item) {
      const rec = item as Record<string, unknown>;
      if (typeof rec.quote === 'string' && rec.quote.trim().length > 0) {
        out.push({
          quote: rec.quote,
          speaker: typeof rec.speaker === 'string' ? rec.speaker : null,
          timestamp: typeof rec.timestamp === 'string' ? rec.timestamp : null,
          source: typeof rec.source === 'string' ? rec.source : null,
        });
      }
    }
  }
  return out;
}

function mapScopeChangeRow(
  row: ScopeChangeRow,
  extra?: {
    projectName?: string;
    baseVersionLabel?: string | null;
    sourceMeetingTitle?: string | null;
    targetRequirementCode?: string | null;
  },
): ScopeChange {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    projectName: extra?.projectName,
    baseVersionId: row.base_version_id,
    baseVersionLabel: extra?.baseVersionLabel,
    sourceMeetingId: row.source_meeting_id,
    sourceMeetingTitle: extra?.sourceMeetingTitle,
    targetRequirementId: row.target_requirement_id,
    targetRequirementCode: extra?.targetRequirementCode,
    decisionId: row.decision_id,
    title: row.title,
    originalScopeText: row.original_scope_text,
    proposedScopeText: row.proposed_scope_text,
    classification: row.classification,
    impactSummary: row.impact_summary,
    explanation: row.explanation,
    evidenceQuotes: mapEvidenceQuotes(row.evidence_quotes),
    effortImpact: row.effort_impact,
    timelineImpact: row.timeline_impact,
    costImpact: row.cost_impact,
    dependencyImpact: row.dependency_impact,
    impactCertainty: row.impact_certainty,
    contradictionDetails: row.contradiction_details,
    aiConfidence: row.ai_confidence !== null ? Number(row.ai_confidence) : null,
    reviewStatus: row.review_status,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    reviewNotes: row.review_notes,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapScopeApprovalRow(row: ScopeApprovalRow): ScopeApproval {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    scopeVersionId: row.scope_version_id,
    scopeChangeId: row.scope_change_id,
    status: row.status,
    decidedBy: row.decided_by,
    decidedByName: row.decided_by_name,
    decisionNotes: row.decision_notes,
    decidedAt: row.decided_at,
    createdAt: row.created_at,
  };
}

export class SupabaseScopeVersionRepository {
  async listByProject(
    organizationId: string,
    projectId: string,
  ): Promise<ScopeVersion[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('scope_versions')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('project_id', projectId)
      .order('version_number', { ascending: false });

    if (error) {
      throw new Error(`Failed to list scope versions: ${error.message}`);
    }
    return (data ?? []).map(mapScopeVersionRow);
  }

  async getActiveBaseline(
    organizationId: string,
    projectId: string,
  ): Promise<ScopeVersion | null> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('scope_versions')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('project_id', projectId)
      .eq('is_baseline', true)
      .order('version_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to load active baseline: ${error.message}`);
    }
    return data ? mapScopeVersionRow(data) : null;
  }

  async lockBaselineWithApproval(input: {
    projectId: string;
    label: string;
    snapshot: ScopeBaselineSnapshot;
    approvalNotes?: string | null;
  }): Promise<ScopeVersion> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('lock_scope_version_with_approval', {
      target_project_id: input.projectId,
      version_label: input.label,
      snapshot: input.snapshot as unknown as Json,
      approval_notes: input.approvalNotes ?? null,
    });

    if (error || !data) {
      throw new Error(
        `Failed to lock scope baseline: ${error?.message ?? 'unknown error'}`,
      );
    }
    return mapScopeVersionRow(data);
  }

  async listApprovalsByProject(
    organizationId: string,
    projectId: string,
  ): Promise<ScopeApproval[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('scope_approvals')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('project_id', projectId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to list scope approvals: ${error.message}`);
    }
    return (data ?? []).map(mapScopeApprovalRow);
  }
}

export class SupabaseScopeChangeRepository {
  async list(params: {
    organizationId: string;
    projectId?: string;
    reviewStatus?: ApprovalStatus;
    classification?: ScopeChangeClassification;
    page?: number;
    pageSize?: number;
  }): Promise<{
    items: ScopeChange[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const supabase = await createSupabaseServerClient();
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 25));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from('scope_changes')
      .select('*', { count: 'exact' })
      .eq('organization_id', params.organizationId)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (params.projectId) query = query.eq('project_id', params.projectId);
    if (params.reviewStatus) query = query.eq('review_status', params.reviewStatus);
    if (params.classification) query = query.eq('classification', params.classification);

    const { data, count, error } = await query;
    if (error) {
      throw new Error(`Failed to list scope changes: ${error.message}`);
    }

    const rows = data ?? [];
    const total = count ?? rows.length;

    const projectIds = Array.from(new Set(rows.map((r) => r.project_id)));
    const versionIds = Array.from(
      new Set(
        rows.map((r) => r.base_version_id).filter((id): id is string => Boolean(id)),
      ),
    );
    const meetingIds = Array.from(
      new Set(
        rows.map((r) => r.source_meeting_id).filter((id): id is string => Boolean(id)),
      ),
    );
    const reqIds = Array.from(
      new Set(
        rows
          .map((r) => r.target_requirement_id)
          .filter((id): id is string => Boolean(id)),
      ),
    );

    const [projectsRes, versionsRes, meetingsRes, reqsRes] = await Promise.all([
      projectIds.length > 0
        ? supabase.from('projects').select('id, name').in('id', projectIds)
        : Promise.resolve({ data: [] }),
      versionIds.length > 0
        ? supabase.from('scope_versions').select('id, label').in('id', versionIds)
        : Promise.resolve({ data: [] }),
      meetingIds.length > 0
        ? supabase.from('meetings').select('id, title').in('id', meetingIds)
        : Promise.resolve({ data: [] }),
      reqIds.length > 0
        ? supabase.from('requirements').select('id, code').in('id', reqIds)
        : Promise.resolve({ data: [] }),
    ]);

    const projectMap = new Map(
      (projectsRes.data ?? []).map((p) => [p.id, p.name] as const),
    );
    const versionMap = new Map(
      (versionsRes.data ?? []).map((v) => [v.id, v.label] as const),
    );
    const meetingMap = new Map(
      (meetingsRes.data ?? []).map((m) => [m.id, m.title] as const),
    );
    const reqMap = new Map((reqsRes.data ?? []).map((r) => [r.id, r.code] as const));

    return {
      items: rows.map((row) =>
        mapScopeChangeRow(row, {
          projectName: projectMap.get(row.project_id),
          baseVersionLabel: row.base_version_id
            ? (versionMap.get(row.base_version_id) ?? null)
            : null,
          sourceMeetingTitle: row.source_meeting_id
            ? (meetingMap.get(row.source_meeting_id) ?? null)
            : null,
          targetRequirementCode: row.target_requirement_id
            ? (reqMap.get(row.target_requirement_id) ?? null)
            : null,
        }),
      ),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async createBatch(input: {
    organizationId: string;
    projectId: string;
    baseVersionId: string | null;
    sourceMeetingId: string | null;
    actorUserId: string;
    changes: Array<{
      targetRequirementId: string | null;
      title: string;
      originalScopeText: string | null;
      proposedScopeText: string;
      classification: ScopeChangeClassification;
      impactSummary: string;
      explanation: string;
      evidenceQuotes: ScopeChangeEvidenceQuote[];
      effortImpact: string | null;
      timelineImpact: string | null;
      costImpact: string | null;
      dependencyImpact: string | null;
      impactCertainty: ImpactCertainty;
      contradictionDetails: string | null;
      aiConfidence: number;
    }>;
  }): Promise<{ created: ScopeChange[]; skippedDuplicates: number }> {
    const supabase = await createSupabaseServerClient();
    const { data: existingRows } = await supabase
      .from('scope_changes')
      .select('title')
      .eq('organization_id', input.organizationId)
      .eq('project_id', input.projectId);

    const normalize = (s: string) =>
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const existingKeys = new Set((existingRows ?? []).map((r) => normalize(r.title)));
    const created: ScopeChange[] = [];
    let skippedDuplicates = 0;

    for (const item of input.changes) {
      const key = normalize(item.title);
      if (existingKeys.has(key)) {
        skippedDuplicates += 1;
        continue;
      }
      existingKeys.add(key);

      const { data, error } = await supabase
        .from('scope_changes')
        .insert({
          organization_id: input.organizationId,
          project_id: input.projectId,
          base_version_id: input.baseVersionId,
          source_meeting_id: input.sourceMeetingId,
          target_requirement_id: item.targetRequirementId,
          title: item.title,
          original_scope_text: item.originalScopeText,
          proposed_scope_text: item.proposedScopeText,
          classification: item.classification,
          impact_summary: item.impactSummary,
          explanation: item.explanation,
          evidence_quotes: item.evidenceQuotes as unknown as Json,
          effort_impact: item.effortImpact,
          timeline_impact: item.timelineImpact,
          cost_impact: item.costImpact,
          dependency_impact: item.dependencyImpact,
          impact_certainty: item.impactCertainty,
          contradiction_details: item.contradictionDetails,
          ai_confidence: item.aiConfidence,
          review_status: 'pending_review',
          created_by: input.actorUserId,
        })
        .select('*')
        .single();

      if (error || !data) {
        throw new Error(
          `Failed to save scope change: ${error?.message ?? 'unknown error'}`,
        );
      }
      created.push(mapScopeChangeRow(data));
    }

    return { created, skippedDuplicates };
  }

  async reviewChangeTx(input: {
    changeId: string;
    reviewStatus: ApprovalStatus;
    reviewNotes?: string | null;
  }): Promise<ScopeChange> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('review_scope_change_tx', {
      target_change_id: input.changeId,
      next_review_status: input.reviewStatus,
      next_notes: input.reviewNotes ?? null,
    });

    if (error || !data) {
      throw new Error(
        `Failed to review scope change: ${error?.message ?? 'unknown error'}`,
      );
    }
    return mapScopeChangeRow(data);
  }
}
