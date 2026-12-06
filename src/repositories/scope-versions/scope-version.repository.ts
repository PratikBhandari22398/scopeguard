import type { ScopeVersion } from '@/types';

export interface ScopeVersionRepository {
  listByProject(projectId: string): Promise<ScopeVersion[]>;
  findBaseline(projectId: string): Promise<ScopeVersion | null>;
  createImmutableVersion(
    projectId: string,
    label: string,
    snapshotJson: Record<string, unknown>,
  ): Promise<ScopeVersion>;
}

export class SupabaseScopeVersionRepository implements ScopeVersionRepository {
  async listByProject(_projectId: string): Promise<ScopeVersion[]> {
    throw new Error(
      'SupabaseScopeVersionRepository.listByProject is planned for Phase 8 and not yet connected.',
    );
  }

  async findBaseline(_projectId: string): Promise<ScopeVersion | null> {
    throw new Error(
      'SupabaseScopeVersionRepository.findBaseline is planned for Phase 8 and not yet connected.',
    );
  }

  async createImmutableVersion(
    _projectId: string,
    _label: string,
    _snapshotJson: Record<string, unknown>,
  ): Promise<ScopeVersion> {
    throw new Error(
      'SupabaseScopeVersionRepository.createImmutableVersion is planned for Phase 8 and not yet connected.',
    );
  }
}
