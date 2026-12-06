import type { ScopeVersionRepository } from '@/repositories/scope-versions/scope-version.repository';
import type { ScopeVersion } from '@/types';

export class ScopeService {
  constructor(private readonly scopeVersionRepository: ScopeVersionRepository) {}

  async listScopeVersions(projectId: string): Promise<ScopeVersion[]> {
    return this.scopeVersionRepository.listByProject(projectId);
  }

  async getActiveBaseline(projectId: string): Promise<ScopeVersion | null> {
    return this.scopeVersionRepository.findBaseline(projectId);
  }
}
