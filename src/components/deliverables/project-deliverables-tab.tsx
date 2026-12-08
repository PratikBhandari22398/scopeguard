'use client';

import * as React from 'react';
import { DeliverablesView } from '@/components/deliverables/deliverables-view';
import type { Deliverable, Project, Requirement } from '@/types';

interface ProjectDeliverablesTabProps {
  project: Project;
  requirements?: Requirement[];
  canWrite: boolean;
}

export function ProjectDeliverablesTab({
  project,
  requirements = [],
  canWrite,
}: ProjectDeliverablesTabProps) {
  const [items, setItems] = React.useState<Deliverable[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    fetch(`/api/projects/${project.id}/deliverables?pageSize=100`, {
      cache: 'no-store',
    })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          setError(json?.error?.message ?? 'Unable to load deliverables.');
          setItems([]);
          return;
        }
        setItems(Array.isArray(json.items) ? json.items : []);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to load deliverables.');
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
        Loading project deliverables...
      </div>
    );
  }

  return (
    <DeliverablesView
      initialItems={items}
      projects={[project]}
      requirements={requirements}
      fixedProjectId={project.id}
      canWrite={canWrite}
      loadError={error}
    />
  );
}
