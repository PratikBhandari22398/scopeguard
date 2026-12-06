import type { Requirement } from '@/types';

export interface RequirementRepository {
  listByProject(projectId: string): Promise<Requirement[]>;
  findById(requirementId: string): Promise<Requirement | null>;
}

export class SupabaseRequirementRepository implements RequirementRepository {
  async listByProject(_projectId: string): Promise<Requirement[]> {
    throw new Error(
      'SupabaseRequirementRepository.listByProject is planned for Phase 4 and not yet connected.',
    );
  }

  async findById(_requirementId: string): Promise<Requirement | null> {
    throw new Error(
      'SupabaseRequirementRepository.findById is planned for Phase 4 and not yet connected.',
    );
  }
}
