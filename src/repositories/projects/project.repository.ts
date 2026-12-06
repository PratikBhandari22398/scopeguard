import type { CreateProjectInput, Project, UpdateProjectInput } from '@/types';

export interface ProjectRepository {
  listByOrganization(organizationId: string): Promise<Project[]>;
  findById(projectId: string): Promise<Project | null>;
  create(organizationId: string, input: CreateProjectInput): Promise<Project>;
  update(projectId: string, input: UpdateProjectInput): Promise<Project>;
}

/**
 * Supabase implementation placeholder for Phase 2 (Project Management).
 * Explicitly throws until Supabase persistence is wired with authenticated RLS context.
 */
export class SupabaseProjectRepository implements ProjectRepository {
  async listByOrganization(_organizationId: string): Promise<Project[]> {
    throw new Error(
      'SupabaseProjectRepository.listByOrganization is planned for Phase 2 and not yet connected.',
    );
  }

  async findById(_projectId: string): Promise<Project | null> {
    throw new Error(
      'SupabaseProjectRepository.findById is planned for Phase 2 and not yet connected.',
    );
  }

  async create(_organizationId: string, _input: CreateProjectInput): Promise<Project> {
    throw new Error(
      'SupabaseProjectRepository.create is planned for Phase 2 and not yet connected.',
    );
  }

  async update(_projectId: string, _input: UpdateProjectInput): Promise<Project> {
    throw new Error(
      'SupabaseProjectRepository.update is planned for Phase 2 and not yet connected.',
    );
  }
}
