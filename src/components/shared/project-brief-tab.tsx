'use client';

import * as React from 'react';
import { ProjectBriefView } from '@/components/shared/project-brief-view';
import type { DynamicProjectBrief, Project } from '@/types';

interface ProjectBriefTabProps {
  project: Project;
  canWrite: boolean;
}

export function ProjectBriefTab({ project, canWrite }: ProjectBriefTabProps) {
  const [brief, setBrief] = React.useState<DynamicProjectBrief | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    fetch(`/api/projects/${project.id}/brief`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          setError(json?.error?.message ?? 'Unable to generate project brief.');
        } else if (json.brief) {
          setBrief(json.brief);
        }
        setLoaded(true);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to generate project brief.');
          setLoaded(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [project.id]);

  if (!loaded) {
    return (
      <div className="rounded-xl border border-beige bg-surface p-6 text-xs text-muted">
        Generating live dynamic project brief...
      </div>
    );
  }

  return (
    <ProjectBriefView
      initialBrief={brief}
      projects={[project]}
      fixedProjectId={project.id}
      canWrite={canWrite}
      loadError={error}
    />
  );
}
