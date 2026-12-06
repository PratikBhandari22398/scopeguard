export interface FeatureModuleMeta {
  id: string;
  name: string;
  roadmapPhase: string;
  status: 'scaffolded' | 'planned' | 'implemented';
  description: string;
}

export const AUTH_FEATURE: FeatureModuleMeta = {
  id: 'auth',
  name: 'Authentication & Organization Access',
  roadmapPhase: 'Phase 1-2',
  status: 'scaffolded',
  description:
    'Supabase Auth session handling, organization membership lookup, and RBAC guards.',
};
