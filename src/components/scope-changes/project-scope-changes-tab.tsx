'use client';

import * as React from 'react';
import { ScopeChangesView } from '@/components/scope-changes/scope-changes-view';
import type { Meeting, Project, ScopeApproval, ScopeChange, ScopeVersion } from '@/types';

interface ProjectScopeChangesTabProps {
  project: Project;
  meetings: Meeting[];
  canWrite: boolean;
}

export function ProjectScopeChangesTab({
  project,
  meetings,
  canWrite,
}: ProjectScopeChangesTabProps) {
  const [changes, setChanges] = React.useState<ScopeChange[] | null>(null);
  const [versions, setVersions] = React.useState<ScopeVersion[]>([]);
  const [approvals, setApprovals] = React.useState<ScopeApproval[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch(`/api/projects/${project.id}/scope-changes?pageSize=100`, {
        cache: 'no-store',
      }),
      fetch(`/api/projects/${project.id}/scope-versions`, { cache: 'no-store' }),
    ])
      .then(async ([changesRes, versionsRes]) => {
        if (cancelled) return;
        const changesJson = await changesRes.json().catch(() => ({}));
        const versionsJson = await versionsRes.json().catch(() => ({}));
        if (!changesRes.ok) {
          setError(changesJson?.error?.message ?? 'Unable to load scope changes.');
        }
        setChanges(Array.isArray(changesJson.items) ? changesJson.items : []);
        setVersions(Array.isArray(versionsJson.versions) ? versionsJson.versions : []);
        setApprovals(Array.isArray(versionsJson.approvals) ? versionsJson.approvals : []);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Unable to load scope changes.');
          setChanges([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [project.id]);

  if (changes === null) {
    return (
      <div className="rounded-xl border border-beige bg-surface p-6 text-xs text-muted">
        Loading scope baseline & change intelligence...
      </div>
    );
  }

  return (
    <ScopeChangesView
      initialChanges={changes}
      initialVersions={versions}
      initialApprovals={approvals}
      projects={[project]}
      meetings={meetings}
      fixedProjectId={project.id}
      canWrite={canWrite}
      loadError={error}
    />
  );
}
