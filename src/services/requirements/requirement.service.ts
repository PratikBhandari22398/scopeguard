import type { RequirementRepository } from '@/repositories/requirements/requirement.repository';
import type { Requirement } from '@/types';

export class RequirementService {
  constructor(private readonly requirementRepository: RequirementRepository) {}

  async listRequirements(projectId: string): Promise<Requirement[]> {
    return this.requirementRepository.listByProject(projectId);
  }

  async getRequirement(requirementId: string): Promise<Requirement | null> {
    return this.requirementRepository.findById(requirementId);
  }
}
