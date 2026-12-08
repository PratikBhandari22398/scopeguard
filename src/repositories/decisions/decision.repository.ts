import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  DbRow,
  DbUpdate,
  DecisionHistoryAction,
  DecisionLifecycleStatus,
  DecisionStatus,
} from '@/lib/supabase/types';
import type {
  Decision,
  DecisionDashboardStats,
  DecisionHistoryEntry,
} from '@/types/decision';

type DecisionRow = DbRow<'decisions'>;
type DecisionHistoryRow = DbRow<'decision_history'>;

export function mapLifecycleToLegacyStatus(
  lifecycle: DecisionLifecycleStatus,
): DecisionStatus {
  switch (lifecycle) {
    case 'accepted':
      return 'active';
    case 'rejected':
      return 'revoked';
    case 'superseded':
      return 'superseded';
    case 'proposed':
    default:
      return 'pending_clarification';
  }
}

function mapHistoryRow(row: DecisionHistoryRow): DecisionHistoryEntry {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    decisionId: row.decision_id,
    actorUserId: row.actor_user_id,
    action: row.action,
    previousStatus: row.previous_status,
    newStatus: row.new_status,
    notes: row.notes,
    createdAt: row.created_at,
  };
}

function mapDecisionRow(
  row: DecisionRow,
  extra?: {
    projectName?: string;
    meetingTitle?: string | null;
    requirementCode?: string | null;
    history?: DecisionHistoryEntry[];
  },
): Decision {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    projectName: extra?.projectName,
    meetingId: row.meeting_id,
    meetingTitle: extra?.meetingTitle,
    requirementId: row.requirement_id,
    requirementCode: extra?.requirementCode,
    title: row.title,
    rationale: row.rationale,
    decidedByLabel: row.decided_by_label,
    decidedAt: row.decided_at,
    status: row.status,
    lifecycleStatus: row.lifecycle_status,
    ownerUserId: row.owner_user_id,
    evidenceQuote: row.evidence_quote,
    speaker: row.speaker,
    timestampLabel: row.timestamp_label,
    extractionRunId: row.extraction_run_id,
    aiConfidence: row.ai_confidence !== null ? Number(row.ai_confidence) : null,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    reviewNotes: row.review_notes,
    createdBy: row.created_by,
    supersedesDecisionId: row.supersedes_decision_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    history: extra?.history,
  };
}

function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export class SupabaseDecisionRepository {
  async list(params: {
    organizationId: string;
    projectId?: string;
    lifecycleStatus?: DecisionLifecycleStatus;
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<{
    items: Decision[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
    stats: DecisionDashboardStats;
  }> {
    const supabase = await createSupabaseServerClient();
    const page = Math.max(1, params.page ?? 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 25));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let query = supabase
      .from('decisions')
      .select('*', { count: 'exact' })
      .eq('organization_id', params.organizationId)
      .is('deleted_at', null)
      .order('decided_at', { ascending: false })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (params.projectId) {
      query = query.eq('project_id', params.projectId);
    }
    if (params.lifecycleStatus) {
      query = query.eq('lifecycle_status', params.lifecycleStatus);
    }
    if (params.search && params.search.trim().length > 0) {
      const q = params.search.trim().replace(/,/g, ' ');
      query = query.or(`title.ilike.%${q}%,rationale.ilike.%${q}%`);
    }

    const { data, count, error } = await query;
    if (error) {
      throw new Error(`Failed to list decisions: ${error.message}`);
    }

    const rows = data ?? [];
    const total = count ?? rows.length;

    let statsQuery = supabase
      .from('decisions')
      .select('lifecycle_status')
      .eq('organization_id', params.organizationId)
      .is('deleted_at', null);

    if (params.projectId) {
      statsQuery = statsQuery.eq('project_id', params.projectId);
    }

    const { data: statsRows } = await statsQuery;
    const stats: DecisionDashboardStats = {
      total: statsRows?.length ?? 0,
      proposed: 0,
      accepted: 0,
      rejected: 0,
      superseded: 0,
    };

    for (const r of statsRows ?? []) {
      if (r.lifecycle_status === 'proposed') stats.proposed += 1;
      else if (r.lifecycle_status === 'accepted') stats.accepted += 1;
      else if (r.lifecycle_status === 'rejected') stats.rejected += 1;
      else if (r.lifecycle_status === 'superseded') stats.superseded += 1;
    }

    const projectIds = Array.from(new Set(rows.map((r) => r.project_id)));
    const meetingIds = Array.from(
      new Set(rows.map((r) => r.meeting_id).filter((id): id is string => Boolean(id))),
    );
    const reqIds = Array.from(
      new Set(
        rows.map((r) => r.requirement_id).filter((id): id is string => Boolean(id)),
      ),
    );

    const [projectsRes, meetingsRes, reqsRes] = await Promise.all([
      projectIds.length > 0
        ? supabase.from('projects').select('id, name').in('id', projectIds)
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
    const meetingMap = new Map(
      (meetingsRes.data ?? []).map((m) => [m.id, m.title] as const),
    );
    const reqMap = new Map((reqsRes.data ?? []).map((r) => [r.id, r.code] as const));

    return {
      items: rows.map((row) =>
        mapDecisionRow(row, {
          projectName: projectMap.get(row.project_id),
          meetingTitle: row.meeting_id ? (meetingMap.get(row.meeting_id) ?? null) : null,
          requirementCode: row.requirement_id
            ? (reqMap.get(row.requirement_id) ?? null)
            : null,
        }),
      ),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      stats,
    };
  }

  async findById(organizationId: string, decisionId: string): Promise<Decision | null> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('decisions')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('id', decisionId)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch decision: ${error.message}`);
    }
    if (!data) return null;

    const { data: historyRows } = await supabase
      .from('decision_history')
      .select('*')
      .eq('decision_id', decisionId)
      .order('created_at', { ascending: false });

    return mapDecisionRow(data, {
      history: (historyRows ?? []).map(mapHistoryRow),
    });
  }

  async create(input: {
    organizationId: string;
    projectId: string;
    actorUserId: string;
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
    extractionRunId?: string | null;
    aiConfidence?: number | null;
    supersedesDecisionId?: string | null;
  }): Promise<Decision> {
    const supabase = await createSupabaseServerClient();
    const lifecycleStatus = input.lifecycleStatus ?? 'proposed';
    const legacyStatus = mapLifecycleToLegacyStatus(lifecycleStatus);

    const { data, error } = await supabase
      .from('decisions')
      .insert({
        organization_id: input.organizationId,
        project_id: input.projectId,
        meeting_id: input.meetingId ?? null,
        requirement_id: input.requirementId ?? null,
        title: input.title,
        rationale: input.rationale,
        decided_by_label: input.decidedByLabel ?? null,
        decided_at: input.decidedAt ?? new Date().toISOString(),
        status: legacyStatus,
        lifecycle_status: lifecycleStatus,
        evidence_quote: input.evidenceQuote ?? null,
        speaker: input.speaker ?? null,
        timestamp_label: input.timestampLabel ?? null,
        extraction_run_id: input.extractionRunId ?? null,
        ai_confidence: input.aiConfidence ?? null,
        supersedes_decision_id: input.supersedesDecisionId ?? null,
        created_by: input.actorUserId,
        reviewed_by: lifecycleStatus === 'proposed' ? null : input.actorUserId,
        reviewed_at: lifecycleStatus === 'proposed' ? null : new Date().toISOString(),
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(`Failed to create decision: ${error?.message ?? 'unknown error'}`);
    }

    await supabase.from('decision_history').insert({
      organization_id: data.organization_id,
      project_id: data.project_id,
      decision_id: data.id,
      actor_user_id: input.actorUserId,
      action: 'created',
      previous_status: null,
      new_status: data.lifecycle_status,
      notes: input.extractionRunId
        ? 'Extracted from project transcript/requirements via Gemini.'
        : 'Created manually.',
    });

    const created = await this.findById(input.organizationId, data.id);
    return created ?? mapDecisionRow(data);
  }

  async update(input: {
    organizationId: string;
    decisionId: string;
    actorUserId: string;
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
  }): Promise<Decision | null> {
    const supabase = await createSupabaseServerClient();
    const existing = await this.findById(input.organizationId, input.decisionId);
    if (!existing) return null;

    const nextLifecycle = input.lifecycleStatus ?? existing.lifecycleStatus ?? 'proposed';
    const statusChanged = nextLifecycle !== existing.lifecycleStatus;

    const updatePayload: DbUpdate<'decisions'> = {};
    if (input.title !== undefined) updatePayload.title = input.title;
    if (input.rationale !== undefined) updatePayload.rationale = input.rationale;
    if (input.decidedByLabel !== undefined) {
      updatePayload.decided_by_label = input.decidedByLabel;
    }
    if (input.requirementId !== undefined)
      updatePayload.requirement_id = input.requirementId;
    if (input.meetingId !== undefined) updatePayload.meeting_id = input.meetingId;
    if (input.evidenceQuote !== undefined)
      updatePayload.evidence_quote = input.evidenceQuote;
    if (input.speaker !== undefined) updatePayload.speaker = input.speaker;
    if (input.timestampLabel !== undefined)
      updatePayload.timestamp_label = input.timestampLabel;
    if (input.supersedesDecisionId !== undefined) {
      updatePayload.supersedes_decision_id = input.supersedesDecisionId;
    }
    if (input.reviewNotes !== undefined) updatePayload.review_notes = input.reviewNotes;

    if (statusChanged) {
      updatePayload.lifecycle_status = nextLifecycle;
      updatePayload.status = mapLifecycleToLegacyStatus(nextLifecycle);
      updatePayload.reviewed_by = input.actorUserId;
      updatePayload.reviewed_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from('decisions')
      .update(updatePayload)
      .eq('organization_id', input.organizationId)
      .eq('id', input.decisionId)
      .is('deleted_at', null)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to update decision: ${error.message}`);
    }
    if (!data) return null;

    let action: DecisionHistoryAction = 'edited';
    if (statusChanged) {
      if (nextLifecycle === 'accepted') action = 'accepted';
      else if (nextLifecycle === 'rejected') action = 'rejected';
      else if (nextLifecycle === 'superseded') action = 'superseded';
      else if (nextLifecycle === 'proposed') action = 'reopened';
    }

    await supabase.from('decision_history').insert({
      organization_id: data.organization_id,
      project_id: data.project_id,
      decision_id: data.id,
      actor_user_id: input.actorUserId,
      action,
      previous_status: existing.lifecycleStatus,
      new_status: nextLifecycle,
      notes: input.reviewNotes ?? null,
    });

    return this.findById(input.organizationId, data.id);
  }

  async softDelete(organizationId: string, decisionId: string): Promise<boolean> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('decisions')
      .update({ deleted_at: new Date().toISOString() })
      .eq('organization_id', organizationId)
      .eq('id', decisionId)
      .is('deleted_at', null)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to delete decision: ${error.message}`);
    }
    return Boolean(data);
  }

  async persistExtractedBatch(input: {
    organizationId: string;
    projectId: string;
    meetingId: string | null;
    actorUserId: string;
    decisions: Array<{
      title: string;
      rationale: string;
      decidedByLabel: string | null;
      lifecycleStatus: DecisionLifecycleStatus;
      evidenceQuote: string;
      speaker: string | null;
      timestampLabel: string | null;
      requirementId: string | null;
      aiConfidence: number;
    }>;
  }): Promise<{ created: Decision[]; skippedDuplicates: number }> {
    const existing = await this.list({
      organizationId: input.organizationId,
      projectId: input.projectId,
      page: 1,
      pageSize: 100,
    });
    const existingKeys = new Set(existing.items.map((d) => normalizeTitleKey(d.title)));

    const created: Decision[] = [];
    let skippedDuplicates = 0;

    for (const item of input.decisions) {
      const key = normalizeTitleKey(item.title);
      if (existingKeys.has(key)) {
        skippedDuplicates += 1;
        continue;
      }
      existingKeys.add(key);

      const saved = await this.create({
        organizationId: input.organizationId,
        projectId: input.projectId,
        meetingId: input.meetingId,
        requirementId: item.requirementId,
        actorUserId: input.actorUserId,
        title: item.title,
        rationale: item.rationale,
        decidedByLabel: item.decidedByLabel,
        lifecycleStatus: item.lifecycleStatus,
        evidenceQuote: item.evidenceQuote,
        speaker: item.speaker,
        timestampLabel: item.timestampLabel,
        aiConfidence: item.aiConfidence,
      });
      created.push(saved);
    }

    return { created, skippedDuplicates };
  }
}
