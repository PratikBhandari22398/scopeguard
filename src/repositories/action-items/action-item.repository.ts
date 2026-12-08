import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  ActionItemPriority,
  ActionItemStatus,
  DbRow,
  DbUpdate,
} from '@/lib/supabase/types';
import type { ActionItem } from '@/types/scope';

type ActionItemRow = DbRow<'action_items'>;

function computeIsOverdue(dueDate: string | null, status: ActionItemStatus): boolean {
  if (!dueDate || status === 'completed') return false;
  const due = new Date(dueDate).getTime();
  if (Number.isNaN(due)) return false;
  return due < Date.now();
}

function mapActionItemRow(
  row: ActionItemRow,
  extra?: {
    projectName?: string;
    meetingTitle?: string | null;
    requirementCode?: string | null;
    decisionTitle?: string | null;
  },
): ActionItem {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    projectName: extra?.projectName,
    requirementId: row.requirement_id,
    requirementCode: extra?.requirementCode,
    meetingId: row.meeting_id,
    meetingTitle: extra?.meetingTitle,
    decisionId: row.decision_id,
    decisionTitle: extra?.decisionTitle,
    title: row.title,
    description: row.description,
    priority: row.priority,
    assigneeName: row.assignee_name,
    assigneeUserId: row.assignee_user_id,
    dueDate: row.due_date,
    status: row.status,
    sourceQuote: row.source_quote,
    speaker: row.speaker,
    timestampLabel: row.timestamp_label,
    extractionRunId: row.extraction_run_id,
    createdBy: row.created_by,
    isOverdue: computeIsOverdue(row.due_date, row.status),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SupabaseActionItemRepository {
  async list(params: {
    organizationId: string;
    projectId?: string;
    status?: ActionItemStatus;
    page?: number;
    pageSize?: number;
  }): Promise<{
    items: ActionItem[];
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
      .from('action_items')
      .select('*', { count: 'exact' })
      .eq('organization_id', params.organizationId)
      .is('deleted_at', null)
      .order('due_date', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (params.projectId) query = query.eq('project_id', params.projectId);
    if (params.status) query = query.eq('status', params.status);

    const { data, count, error } = await query;
    if (error) {
      throw new Error(`Failed to list action items: ${error.message}`);
    }

    const rows = data ?? [];
    const total = count ?? rows.length;
    const projectIds = Array.from(new Set(rows.map((r) => r.project_id)));
    const meetingIds = Array.from(
      new Set(rows.map((r) => r.meeting_id).filter((id): id is string => Boolean(id))),
    );
    const reqIds = Array.from(
      new Set(
        rows.map((r) => r.requirement_id).filter((id): id is string => Boolean(id)),
      ),
    );
    const decisionIds = Array.from(
      new Set(rows.map((r) => r.decision_id).filter((id): id is string => Boolean(id))),
    );

    const [projectsRes, meetingsRes, reqsRes, decisionsRes] = await Promise.all([
      projectIds.length > 0
        ? supabase.from('projects').select('id, name').in('id', projectIds)
        : Promise.resolve({ data: [] }),
      meetingIds.length > 0
        ? supabase.from('meetings').select('id, title').in('id', meetingIds)
        : Promise.resolve({ data: [] }),
      reqIds.length > 0
        ? supabase.from('requirements').select('id, code').in('id', reqIds)
        : Promise.resolve({ data: [] }),
      decisionIds.length > 0
        ? supabase.from('decisions').select('id, title').in('id', decisionIds)
        : Promise.resolve({ data: [] }),
    ]);

    const projectMap = new Map(
      (projectsRes.data ?? []).map((p) => [p.id, p.name] as const),
    );
    const meetingMap = new Map(
      (meetingsRes.data ?? []).map((m) => [m.id, m.title] as const),
    );
    const reqMap = new Map((reqsRes.data ?? []).map((r) => [r.id, r.code] as const));
    const decisionMap = new Map(
      (decisionsRes.data ?? []).map((d) => [d.id, d.title] as const),
    );

    return {
      items: rows.map((row) =>
        mapActionItemRow(row, {
          projectName: projectMap.get(row.project_id),
          meetingTitle: row.meeting_id ? (meetingMap.get(row.meeting_id) ?? null) : null,
          requirementCode: row.requirement_id
            ? (reqMap.get(row.requirement_id) ?? null)
            : null,
          decisionTitle: row.decision_id
            ? (decisionMap.get(row.decision_id) ?? null)
            : null,
        }),
      ),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async create(input: {
    organizationId: string;
    projectId: string;
    actorUserId: string;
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
  }): Promise<ActionItem> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('action_items')
      .insert({
        organization_id: input.organizationId,
        project_id: input.projectId,
        title: input.title,
        description: input.description ?? null,
        priority: input.priority ?? 'medium',
        assignee_name: input.assigneeName ?? null,
        due_date: input.dueDate ?? null,
        status: input.status ?? 'open',
        requirement_id: input.requirementId ?? null,
        meeting_id: input.meetingId ?? null,
        decision_id: input.decisionId ?? null,
        source_quote: input.sourceQuote ?? null,
        speaker: input.speaker ?? null,
        timestamp_label: input.timestampLabel ?? null,
        created_by: input.actorUserId,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(
        `Failed to create action item: ${error?.message ?? 'unknown error'}`,
      );
    }
    return mapActionItemRow(data);
  }

  async update(input: {
    organizationId: string;
    itemId: string;
    title?: string;
    description?: string | null;
    priority?: ActionItemPriority;
    assigneeName?: string | null;
    dueDate?: string | null;
    status?: ActionItemStatus;
    requirementId?: string | null;
    decisionId?: string | null;
  }): Promise<ActionItem | null> {
    const supabase = await createSupabaseServerClient();
    const patch: DbUpdate<'action_items'> = {};
    if (input.title !== undefined) patch.title = input.title;
    if (input.description !== undefined) patch.description = input.description;
    if (input.priority !== undefined) patch.priority = input.priority;
    if (input.assigneeName !== undefined) patch.assignee_name = input.assigneeName;
    if (input.dueDate !== undefined) patch.due_date = input.dueDate;
    if (input.status !== undefined) patch.status = input.status;
    if (input.requirementId !== undefined) patch.requirement_id = input.requirementId;
    if (input.decisionId !== undefined) patch.decision_id = input.decisionId;

    const { data, error } = await supabase
      .from('action_items')
      .update(patch)
      .eq('organization_id', input.organizationId)
      .eq('id', input.itemId)
      .is('deleted_at', null)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to update action item: ${error.message}`);
    }
    return data ? mapActionItemRow(data) : null;
  }

  async softDelete(organizationId: string, itemId: string): Promise<boolean> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('action_items')
      .update({ deleted_at: new Date().toISOString() })
      .eq('organization_id', organizationId)
      .eq('id', itemId)
      .is('deleted_at', null)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to delete action item: ${error.message}`);
    }
    return Boolean(data);
  }

  async persistExtractedBatch(input: {
    organizationId: string;
    projectId: string;
    meetingId: string;
    actorUserId: string;
    items: Array<{
      title: string;
      description: string | null;
      assigneeName: string | null;
      dueDate: string | null;
      priority: ActionItemPriority;
      sourceQuote: string;
      speaker: string | null;
      timestampLabel: string | null;
    }>;
  }): Promise<{ created: ActionItem[]; skippedDuplicates: number }> {
    const existing = await this.list({
      organizationId: input.organizationId,
      projectId: input.projectId,
      page: 1,
      pageSize: 100,
    });
    const norm = (s: string) =>
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const keys = new Set(existing.items.map((i) => norm(i.title)));
    const created: ActionItem[] = [];
    let skippedDuplicates = 0;

    for (const item of input.items) {
      const k = norm(item.title);
      if (keys.has(k)) {
        skippedDuplicates += 1;
        continue;
      }
      keys.add(k);
      const saved = await this.create({
        organizationId: input.organizationId,
        projectId: input.projectId,
        meetingId: input.meetingId,
        actorUserId: input.actorUserId,
        title: item.title,
        description: item.description,
        assigneeName: item.assigneeName,
        dueDate: item.dueDate,
        priority: item.priority,
        sourceQuote: item.sourceQuote,
        speaker: item.speaker,
        timestampLabel: item.timestampLabel,
      });
      created.push(saved);
    }

    return { created, skippedDuplicates };
  }
}
