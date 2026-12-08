'use client';

import * as React from 'react';
import { DecisionsView } from '@/components/decisions/decisions-view';
import type { Decision, DecisionDashboardStats, Meeting, Project } from '@/types';

const EMPTY_STATS: DecisionDashboardStats = {
  total: 0,
  proposed: 0,
  accepted: 0,
  rejected: 0,
  superseded: 0,
};

interface ProjectDecisionsTabProps {
  project: Project;
  meetings: Meeting[];
  canWrite: boolean;
}

export function ProjectDecisionsTab({
  project,
  meetings,
  canWrite,
}: ProjectDecisionsTabProps) {
  const [items, setItems] = React.useState<Decision[] | null>(null);
  const [stats, setStats] = React.useState<DecisionDashboardStats>(EMPTY_STATS);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    fetch(`/api/projects/${project.id}/decisions?pageSize=100`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          setError(json?.error?.message ?? 'Unable to load project decisions.');
          setItems([]);
          return;
        }
        setItems(Array.isArray(json.items) ? json.items : []);
        if (json.stats) setStats(json.stats);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to load project decisions.');
          setItems([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [project.id]);

  if (items === null) {
    return (
      <div className="rounded-xl border border-beige bg-surface p-6 text-xs text-muted">
        Loading project decisions...
      </div>
    );
  }

  return (
    <DecisionsView
      initialItems={items}
      initialStats={stats}
      projects={[project]}
      meetings={meetings}
      fixedProjectId={project.id}
      canWrite={canWrite}
      loadError={error}
    />
  );
}
