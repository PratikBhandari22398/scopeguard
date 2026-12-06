import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  CreateProjectInput,
  PaginatedProjectsResult,
  Project,
  ProjectListQuery,
  ProjectMember,
  UpdateProjectInput,
} from '@/types';
import type { DbRow, DbUpdate, ProjectMemberRole } from '@/types/database';

export interface ProjectDependentCounts {
  meetings: number;
  requirements: number;
  decisions: number;
  scopeVersions: number;
}

export interface ProjectRepository {
  listByOrganization(
    organizationId: string,
    query?: ProjectListQuery,
  ): Promise<PaginatedProjectsResult>;
  findById(organizationId: string, projectId: string): Promise<Project | null>;
  create(
    organizationId: string,
    actorUserId: string,
    input: CreateProjectInput,
  ): Promise<Project>;
  update(
    organizationId: string,
    projectId: string,
    input: UpdateProjectInput & { archivedAt?: string | null },
  ): Promise<Project>;
  listMembers(projectId: string): Promise<ProjectMember[]>;
  getMemberRole(projectId: string, userId: string): Promise<ProjectMemberRole | null>;
  upsertMember(
    projectId: string,
    userId: string,
    role: ProjectMemberRole,
  ): Promise<ProjectMember>;
  removeMember(projectId: string, userId: string): Promise<void>;
  isUserOrganizationMember(organizationId: string, userId: string): Promise<boolean>;
  countDependentRecords(projectId: string): Promise<ProjectDependentCounts>;
  deleteEmptyProject(organizationId: string, projectId: string): Promise<void>;
}

type ProjectRowWithOwner = DbRow<'projects'> & {
  owner?:
    | { full_name: string | null; email: string }
    | { full_name: string | null; email: string }[]
    | null;
};

function mapProjectRow(row: ProjectRowWithOwner, members: ProjectMember[] = []): Project {
  const ownerProfile = Array.isArray(row.owner) ? row.owner[0] : row.owner;
  return {
    id: row.id,
    organizationId: row.organization_id,
    name: row.name,
    clientName: row.client_name,
    clientContactEmail: row.client_contact_email,
    projectType: row.project_type,
    description: row.description,
    status: row.status,
    startDate: row.start_date,
    expectedDeadline: row.expected_deadline,
    estimatedBudget: row.estimated_budget === null ? null : Number(row.estimated_budget),
    currency: row.currency,
    priority: row.priority,
    ownerUserId: row.owner_user_id,
    ownerName: ownerProfile?.full_name ?? null,
    ownerEmail: ownerProfile?.email ?? null,
    goals: row.goals,
    notes: row.notes,
    progressPercent: row.progress_percent,
    activeScopeVersionId: row.active_scope_version_id,
    archivedAt: row.archived_at,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    members,
  };
}

function sanitizePostgrestSearch(term: string): string {
  return term.replace(/[,()%_*\\]/g, ' ').trim();
}

export class SupabaseProjectRepository implements ProjectRepository {
  async listByOrganization(
    organizationId: string,
    query: ProjectListQuery = {},
  ): Promise<PaginatedProjectsResult> {
    const supabase = await createSupabaseServerClient();
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(50, Math.max(1, query.pageSize ?? 9));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let builder = supabase
      .from('projects')
      .select('*, owner:profiles!projects_owner_user_id_fkey ( full_name, email )', {
        count: 'exact',
      })
      .eq('organization_id', organizationId)
      .is('deleted_at', null);

    if (query.status && query.status !== 'all') {
      builder = builder.eq('status', query.status);
    } else if (!query.includeArchived) {
      builder = builder.neq('status', 'archived');
    }

    const searchClean = query.search ? sanitizePostgrestSearch(query.search) : '';
    if (searchClean) {
      builder = builder.or(
        `name.ilike.%${searchClean}%,client_name.ilike.%${searchClean}%`,
      );
    }

    const sortBy = query.sortBy ?? 'updated_at';
    if (sortBy === 'expected_deadline') {
      builder = builder.order('expected_deadline', {
        ascending: true,
        nullsFirst: false,
      });
    } else {
      builder = builder.order(sortBy, { ascending: false });
    }

    const { data, count, error } = await builder.range(from, to);
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as ProjectRowWithOwner[];
    const projectIds = rows.map((r) => r.id);
    const membersByProject = new Map<string, ProjectMember[]>();

    if (projectIds.length > 0) {
      const { data: memberRows, error: memberError } = await supabase
        .from('project_members')
        .select(
          'id, project_id, user_id, role, created_at, profiles ( full_name, email )',
        )
        .in('project_id', projectIds)
        .order('created_at', { ascending: true });

      if (memberError) throw new Error(memberError.message);

      for (const m of memberRows ?? []) {
        const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
        const list = membersByProject.get(m.project_id) ?? [];
        list.push({
          id: m.id,
          projectId: m.project_id,
          userId: m.user_id,
          fullName: profile?.full_name ?? null,
          email: profile?.email ?? '',
          role: m.role,
          createdAt: m.created_at,
        });
        membersByProject.set(m.project_id, list);
      }
    }

    const total = count ?? rows.length;
    return {
      items: rows.map((row) => mapProjectRow(row, membersByProject.get(row.id) ?? [])),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async findById(organizationId: string, projectId: string): Promise<Project | null> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('projects')
      .select('*, owner:profiles!projects_owner_user_id_fkey ( full_name, email )')
      .eq('organization_id', organizationId)
      .eq('id', projectId)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    const members = await this.listMembers(projectId);
    return mapProjectRow(data as ProjectRowWithOwner, members);
  }

  async create(
    organizationId: string,
    actorUserId: string,
    input: CreateProjectInput,
  ): Promise<Project> {
    const supabase = await createSupabaseServerClient();
    const ownerId = input.ownerUserId ?? actorUserId;

    const { data, error } = await supabase
      .from('projects')
      .insert({
        organization_id: organizationId,
        name: input.name,
        description: input.description ?? null,
        client_name: input.clientName,
        client_contact_email: input.clientContactEmail ?? null,
        project_type: input.projectType ?? 'software_delivery',
        status: input.status ?? 'planning',
        start_date: input.startDate ?? null,
        expected_deadline: input.expectedDeadline ?? null,
        estimated_budget: input.estimatedBudget ?? null,
        currency: input.currency ?? 'USD',
        priority: input.priority ?? 'medium',
        owner_user_id: ownerId,
        goals: input.goals ?? null,
        notes: input.notes ?? null,
        progress_percent: input.progressPercent ?? 0,
        created_by: actorUserId,
      })
      .select('*, owner:profiles!projects_owner_user_id_fkey ( full_name, email )')
      .single();

    if (error) throw new Error(error.message);

    // Assign any additional organization members selected at creation
    const extraMembers = (input.assignedMemberIds ?? []).filter((id) => id !== ownerId);
    for (const memberUserId of extraMembers) {
      await this.upsertMember(data.id, memberUserId, 'editor');
    }

    const members = await this.listMembers(data.id);
    return mapProjectRow(data as ProjectRowWithOwner, members);
  }

  async update(
    organizationId: string,
    projectId: string,
    input: UpdateProjectInput & { archivedAt?: string | null },
  ): Promise<Project> {
    const supabase = await createSupabaseServerClient();
    const patch: DbUpdate<'projects'> = {};

    if (input.name !== undefined) patch.name = input.name;
    if (input.description !== undefined) patch.description = input.description;
    if (input.clientName !== undefined) patch.client_name = input.clientName;
    if (input.clientContactEmail !== undefined) {
      patch.client_contact_email = input.clientContactEmail;
    }
    if (input.projectType !== undefined) patch.project_type = input.projectType;
    if (input.status !== undefined) patch.status = input.status;
    if (input.startDate !== undefined) patch.start_date = input.startDate;
    if (input.expectedDeadline !== undefined) {
      patch.expected_deadline = input.expectedDeadline;
    }
    if (input.estimatedBudget !== undefined) {
      patch.estimated_budget = input.estimatedBudget;
    }
    if (input.currency !== undefined) patch.currency = input.currency;
    if (input.priority !== undefined) patch.priority = input.priority;
    if (input.ownerUserId !== undefined) patch.owner_user_id = input.ownerUserId;
    if (input.goals !== undefined) patch.goals = input.goals;
    if (input.notes !== undefined) patch.notes = input.notes;
    if (input.progressPercent !== undefined) {
      patch.progress_percent = input.progressPercent;
    }
    if (input.archivedAt !== undefined) patch.archived_at = input.archivedAt;

    const { data, error } = await supabase
      .from('projects')
      .update(patch)
      .eq('organization_id', organizationId)
      .eq('id', projectId)
      .is('deleted_at', null)
      .select('*, owner:profiles!projects_owner_user_id_fkey ( full_name, email )')
      .single();

    if (error) throw new Error(error.message);

    const members = await this.listMembers(projectId);
    return mapProjectRow(data as ProjectRowWithOwner, members);
  }

  async listMembers(projectId: string): Promise<ProjectMember[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('project_members')
      .select('id, project_id, user_id, role, created_at, profiles ( full_name, email )')
      .eq('project_id', projectId)
      .order('created_at', { ascending: true });

    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => {
      const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      return {
        id: row.id,
        projectId: row.project_id,
        userId: row.user_id,
        fullName: profile?.full_name ?? null,
        email: profile?.email ?? '',
        role: row.role,
        createdAt: row.created_at,
      };
    });
  }

  async getMemberRole(
    projectId: string,
    userId: string,
  ): Promise<ProjectMemberRole | null> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('project_members')
      .select('role')
      .eq('project_id', projectId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data?.role ?? null;
  }

  async upsertMember(
    projectId: string,
    userId: string,
    role: ProjectMemberRole,
  ): Promise<ProjectMember> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('project_members')
      .upsert(
        { project_id: projectId, user_id: userId, role },
        { onConflict: 'project_id,user_id' },
      )
      .select('id, project_id, user_id, role, created_at, profiles ( full_name, email )')
      .single();

    if (error) throw new Error(error.message);

    const profile = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;
    return {
      id: data.id,
      projectId: data.project_id,
      userId: data.user_id,
      fullName: profile?.full_name ?? null,
      email: profile?.email ?? '',
      role: data.role,
      createdAt: data.created_at,
    };
  }

  async removeMember(projectId: string, userId: string): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('project_members')
      .delete()
      .eq('project_id', projectId)
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
  }

  async isUserOrganizationMember(
    organizationId: string,
    userId: string,
  ): Promise<boolean> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('organization_members')
      .select('id')
      .eq('organization_id', organizationId)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return Boolean(data);
  }

  async countDependentRecords(projectId: string): Promise<ProjectDependentCounts> {
    const supabase = await createSupabaseServerClient();
    const [meetingsRes, reqRes, decRes, svRes] = await Promise.all([
      supabase
        .from('meetings')
        .select('id', { count: 'exact', head: true })
        .eq('project_id', projectId),
      supabase
        .from('requirements')
        .select('id', { count: 'exact', head: true })
        .eq('project_id', projectId),
      supabase
        .from('decisions')
        .select('id', { count: 'exact', head: true })
        .eq('project_id', projectId),
      supabase
        .from('scope_versions')
        .select('id', { count: 'exact', head: true })
        .eq('project_id', projectId),
    ]);

    return {
      meetings: meetingsRes.count ?? 0,
      requirements: reqRes.count ?? 0,
      decisions: decRes.count ?? 0,
      scopeVersions: svRes.count ?? 0,
    };
  }

  async deleteEmptyProject(organizationId: string, projectId: string): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('organization_id', organizationId)
      .eq('id', projectId);

    if (error) throw new Error(error.message);
  }
}
