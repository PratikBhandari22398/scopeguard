import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { ClarificationStatus, DbRow, DbUpdate } from '@/lib/supabase/types';
import type { ClarificationQuestion } from '@/types/scope';

type ClarificationRow = DbRow<'clarification_questions'>;

function mapClarificationRow(
  row: ClarificationRow,
  requirementCode?: string | null,
): ClarificationQuestion {
  return {
    id: row.id,
    organizationId: row.organization_id,
    projectId: row.project_id,
    requirementId: row.requirement_id,
    requirementCode: requirementCode ?? null,
    meetingId: row.meeting_id,
    question: row.question,
    context: row.context,
    answer: row.answer,
    status: row.status,
    askedBy: row.asked_by,
    answeredBy: row.answered_by,
    answeredAt: row.answered_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SupabaseClarificationRepository {
  async listByProject(
    organizationId: string,
    projectId: string,
  ): Promise<ClarificationQuestion[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('clarification_questions')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('project_id', projectId)
      .is('deleted_at', null)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to list clarifications: ${error.message}`);
    }

    const rows = data ?? [];
    const reqIds = Array.from(
      new Set(
        rows.map((r) => r.requirement_id).filter((id): id is string => Boolean(id)),
      ),
    );
    const { data: reqs } =
      reqIds.length > 0
        ? await supabase.from('requirements').select('id, code').in('id', reqIds)
        : { data: [] };

    const reqMap = new Map((reqs ?? []).map((r) => [r.id, r.code] as const));
    return rows.map((row) =>
      mapClarificationRow(
        row,
        row.requirement_id ? (reqMap.get(row.requirement_id) ?? null) : null,
      ),
    );
  }

  async create(input: {
    organizationId: string;
    projectId: string;
    actorUserId: string;
    question: string;
    context?: string | null;
    requirementId?: string | null;
    meetingId?: string | null;
  }): Promise<ClarificationQuestion> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('clarification_questions')
      .insert({
        organization_id: input.organizationId,
        project_id: input.projectId,
        requirement_id: input.requirementId ?? null,
        meeting_id: input.meetingId ?? null,
        question: input.question,
        context: input.context ?? null,
        status: 'open',
        asked_by: input.actorUserId,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(
        `Failed to create clarification: ${error?.message ?? 'unknown error'}`,
      );
    }
    return mapClarificationRow(data);
  }

  async update(input: {
    organizationId: string;
    projectId: string;
    id: string;
    actorUserId: string;
    answer?: string | null;
    status?: ClarificationStatus;
  }): Promise<ClarificationQuestion | null> {
    const supabase = await createSupabaseServerClient();
    const patch: DbUpdate<'clarification_questions'> = {};
    if (input.answer !== undefined) {
      patch.answer = input.answer;
      if (input.answer && input.answer.trim().length > 0) {
        patch.answered_by = input.actorUserId;
        patch.answered_at = new Date().toISOString();
        if (!input.status) patch.status = 'answered';
      }
    }
    if (input.status !== undefined) patch.status = input.status;

    const { data, error } = await supabase
      .from('clarification_questions')
      .update(patch)
      .eq('organization_id', input.organizationId)
      .eq('project_id', input.projectId)
      .eq('id', input.id)
      .is('deleted_at', null)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to update clarification: ${error.message}`);
    }
    return data ? mapClarificationRow(data) : null;
  }
}
