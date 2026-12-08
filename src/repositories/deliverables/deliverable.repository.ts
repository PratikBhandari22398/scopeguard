import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  ApprovalStatus,
  DbRow,
  DbUpdate,
  DeliverableStatus,
} from '@/lib/supabase/types';
import type { AcceptanceCriterion, Deliverable } from '@/types/scope';

type DeliverableRow = DbRow<'deliverables'>;
type CriterionRow = DbRow<'acceptance_criteria'>;

function mapCriterionRow(row: CriterionRow): AcceptanceCriterion {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    deliverableId: row.deliverable_id,
    statement: row.statement,
    isMet: row.is_met,
    verifiedBy: row.verified_by,
    verifiedAt: row.verified_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapDeliverableRow(
  row: DeliverableRow,
  criteria: AcceptanceCriterion[],
  extra?: {
    projectName?: string;
    requirementCode?: string | null;
    requirementTitle?: string | null;
  },
): Deliverable {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    projectName: extra?.projectName,
    requirementId: row.requirement_id,
    requirementCode: extra?.requirementCode,
    requirementTitle: extra?.requirementTitle,
    title: row.title,
    description: row.description,
    dueDate: row.due_date,
    approvalStatus: row.approval_status,
    status: row.status,
    ownerUserId: row.owner_user_id,
    ownerName: row.owner_name,
    progressPercent: row.progress_percent,
    createdBy: row.created_by,
    acceptanceCriteria: criteria,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SupabaseDeliverableRepository {
  async list(params: {
    organizationId: string;
    projectId?: string;
    status?: DeliverableStatus;
    page?: number;
    pageSize?: number;
  }): Promise<{
    items: Deliverable[];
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
      .from('deliverables')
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
      throw new Error(`Failed to list deliverables: ${error.message}`);
    }

    const rows = data ?? [];
    const total = count ?? rows.length;
    const ids = rows.map((r) => r.id);
    const projectIds = Array.from(new Set(rows.map((r) => r.project_id)));
    const reqIds = Array.from(
      new Set(
        rows.map((r) => r.requirement_id).filter((id): id is string => Boolean(id)),
      ),
    );

    const [criteriaRes, projectsRes, reqsRes] = await Promise.all([
      ids.length > 0
        ? supabase
            .from('acceptance_criteria')
            .select('*')
            .in('deliverable_id', ids)
            .order('created_at', { ascending: true })
        : Promise.resolve({ data: [] }),
      projectIds.length > 0
        ? supabase.from('projects').select('id, name').in('id', projectIds)
        : Promise.resolve({ data: [] }),
      reqIds.length > 0
        ? supabase.from('requirements').select('id, code, title').in('id', reqIds)
        : Promise.resolve({ data: [] }),
    ]);

    const criteriaByDeliverable = new Map<string, AcceptanceCriterion[]>();
    for (const c of criteriaRes.data ?? []) {
      const list = criteriaByDeliverable.get(c.deliverable_id) ?? [];
      list.push(mapCriterionRow(c));
      criteriaByDeliverable.set(c.deliverable_id, list);
    }

    const projectMap = new Map(
      (projectsRes.data ?? []).map((p) => [p.id, p.name] as const),
    );
    const reqMap = new Map((reqsRes.data ?? []).map((r) => [r.id, r] as const));

    return {
      items: rows.map((row) => {
        const req = row.requirement_id ? reqMap.get(row.requirement_id) : undefined;
        return mapDeliverableRow(row, criteriaByDeliverable.get(row.id) ?? [], {
          projectName: projectMap.get(row.project_id),
          requirementCode: req?.code ?? null,
          requirementTitle: req?.title ?? null,
        });
      }),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async findById(
    organizationId: string,
    deliverableId: string,
  ): Promise<Deliverable | null> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('deliverables')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('id', deliverableId)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to fetch deliverable: ${error.message}`);
    }
    if (!data) return null;

    const { data: criteria } = await supabase
      .from('acceptance_criteria')
      .select('*')
      .eq('deliverable_id', deliverableId)
      .order('created_at', { ascending: true });

    return mapDeliverableRow(data, (criteria ?? []).map(mapCriterionRow));
  }

  async create(input: {
    organizationId: string;
    projectId: string;
    actorUserId: string;
    title: string;
    description?: string | null;
    requirementId?: string | null;
    ownerName?: string | null;
    dueDate?: string | null;
    status?: DeliverableStatus;
    progressPercent?: number;
    acceptanceCriteria?: string[];
  }): Promise<Deliverable> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('deliverables')
      .insert({
        organization_id: input.organizationId,
        project_id: input.projectId,
        requirement_id: input.requirementId ?? null,
        title: input.title,
        description: input.description ?? null,
        owner_name: input.ownerName ?? null,
        due_date: input.dueDate ?? null,
        status: input.status ?? 'pending',
        progress_percent: input.progressPercent ?? 0,
        created_by: input.actorUserId,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(
        `Failed to create deliverable: ${error?.message ?? 'unknown error'}`,
      );
    }

    const statements = (input.acceptanceCriteria ?? [])
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (statements.length > 0) {
      await supabase.from('acceptance_criteria').insert(
        statements.map((statement) => ({
          organization_id: data.organization_id,
          project_id: data.project_id,
          deliverable_id: data.id,
          statement,
        })),
      );
    }

    const created = await this.findById(input.organizationId, data.id);
    return created ?? mapDeliverableRow(data, []);
  }

  async update(input: {
    organizationId: string;
    deliverableId: string;
    actorUserId: string;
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
  }): Promise<Deliverable | null> {
    const supabase = await createSupabaseServerClient();
    const existing = await this.findById(input.organizationId, input.deliverableId);
    if (!existing) return null;

    const patch: DbUpdate<'deliverables'> = {};
    if (input.title !== undefined) patch.title = input.title;
    if (input.description !== undefined) patch.description = input.description;
    if (input.requirementId !== undefined) patch.requirement_id = input.requirementId;
    if (input.ownerName !== undefined) patch.owner_name = input.ownerName;
    if (input.dueDate !== undefined) patch.due_date = input.dueDate;
    if (input.status !== undefined) patch.status = input.status;
    if (input.progressPercent !== undefined)
      patch.progress_percent = input.progressPercent;
    if (input.approvalStatus !== undefined) patch.approval_status = input.approvalStatus;

    if (input.status === 'completed' && input.progressPercent === undefined) {
      patch.progress_percent = 100;
    }

    if (Object.keys(patch).length > 0) {
      const { error } = await supabase
        .from('deliverables')
        .update(patch)
        .eq('organization_id', input.organizationId)
        .eq('id', input.deliverableId)
        .is('deleted_at', null);

      if (error) {
        throw new Error(`Failed to update deliverable: ${error.message}`);
      }
    }

    if (input.addCriterionStatement) {
      const { error: addErr } = await supabase.from('acceptance_criteria').insert({
        organization_id: existing.organizationId ?? input.organizationId,
        project_id: existing.projectId,
        deliverable_id: existing.id,
        statement: input.addCriterionStatement,
      });
      if (addErr) {
        throw new Error(`Failed to add acceptance criterion: ${addErr.message}`);
      }
    }

    if (input.toggleCriterion) {
      const { error: toggleErr } = await supabase
        .from('acceptance_criteria')
        .update({
          is_met: input.toggleCriterion.isMet,
          verified_by: input.toggleCriterion.isMet ? input.actorUserId : null,
          verified_at: input.toggleCriterion.isMet ? new Date().toISOString() : null,
        })
        .eq('deliverable_id', existing.id)
        .eq('id', input.toggleCriterion.id);
      if (toggleErr) {
        throw new Error(`Failed to update acceptance criterion: ${toggleErr.message}`);
      }
    }

    if (
      (input.addCriterionStatement || input.toggleCriterion) &&
      input.progressPercent === undefined
    ) {
      const { data: allCriteria } = await supabase
        .from('acceptance_criteria')
        .select('is_met')
        .eq('deliverable_id', existing.id);

      const total = allCriteria?.length ?? 0;
      if (total > 0) {
        const met = (allCriteria ?? []).filter((c) => c.is_met).length;
        const computed = Math.round((met / total) * 100);
        await supabase
          .from('deliverables')
          .update({ progress_percent: computed })
          .eq('organization_id', input.organizationId)
          .eq('id', input.deliverableId);
      }
    }

    return this.findById(input.organizationId, input.deliverableId);
  }

  async softDelete(organizationId: string, deliverableId: string): Promise<boolean> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('deliverables')
      .update({ deleted_at: new Date().toISOString() })
      .eq('organization_id', organizationId)
      .eq('id', deliverableId)
      .is('deleted_at', null)
      .select('id')
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to delete deliverable: ${error.message}`);
    }
    return Boolean(data);
  }
}
