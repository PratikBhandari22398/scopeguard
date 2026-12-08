'use client';

import * as React from 'react';
import { ActionItemsView } from '@/components/action-items/action-items-view';
import type { ActionItem, Meeting, Project } from '@/types';

interface ProjectActionItemsTabProps {
  project: Project;
  meetings: Meeting[];
  canWrite: boolean;
}

export function ProjectActionItemsTab({
  project,
  meetings,
  canWrite,
}: ProjectActionItemsTabProps) {
  const [items, setItems] = React.useState<ActionItem[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    fetch(`/api/projects/${project.id}/action-items?pageSize=100`, {
      cache: 'no-store',
    })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          setError(json?.error?.message ?? 'Unable to load action items.');
          setItems([]);
          return;
        }
        setItems(Array.isArray(json.items) ? json.items : []);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to load action items.');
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
        Loading project action items...
      </div>
    );
  }

  return (
    <ActionItemsView
      initialItems={items}
      projects={[project]}
      meetings={meetings}
      fixedProjectId={project.id}
      canWrite={canWrite}
      loadError={error}
    />
  );
}
