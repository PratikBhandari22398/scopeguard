import type { FeatureModuleMeta } from '@/features/auth';

export const ORGANIZATIONS_FEATURE: FeatureModuleMeta = {
  id: 'organizations',
  name: 'Organizations & Team Members',
  roadmapPhase: 'Phase 2',
  status: 'scaffolded',
  description:
    'Multi-tenant organization workspaces, membership roles (owner, admin, member, viewer), and access control.',
};
