'use client';

import * as React from 'react';
import { FolderPlus, Search, Shield } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { DemoBanner } from '@/components/shared/demo-banner';
import { EmptyState } from '@/components/shared/empty-state';
import { CreateProjectDialog } from '@/components/projects/create-project-dialog';
import { PROJECT_STATUS_META } from '@/lib/constants/statuses';
import { DEMO_PROJECTS } from '@/lib/data/demo-data';
import { formatDateShort } from '@/lib/utils/format';
import type { Project, ProjectStatus } from '@/types';

export function ProjectsView() {
  const [projects, setProjects] = React.useState<Project[]>(DEMO_PROJECTS);
  const [query, setQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'all' | ProjectStatus>('all');
  const [createOpen, setCreateOpen] = React.useState(false);

  const filtered = React.useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesStatus = statusFilter === 'all' || project.status === statusFilter;
      const matchesQuery =
        !normalized ||
        project.name.toLowerCase().includes(normalized) ||
        project.clientName.toLowerCase().includes(normalized) ||
        (project.description ?? '').toLowerCase().includes(normalized);
      return matchesStatus && matchesQuery;
    });
  }, [projects, query, statusFilter]);

  return (
    <div className="space-y-6">
      <DemoBanner
        title="Projects Preview"
        description="Creating a project validates inputs via Zod and updates in-memory preview state. PostgreSQL persistence is scheduled for Phase 2."
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <search className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects or clients..."
              aria-label="Search projects"
              className="pl-9"
            />
          </div>
          <div className="sm:w-44">
            <Select
              aria-label="Filter projects by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ProjectStatus)}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </Select>
          </div>
        </search>

        <Button onClick={() => setCreateOpen(true)}>
          <FolderPlus className="h-4 w-4" aria-hidden="true" />
          Create Project
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderPlus}
          title="No matching sample projects"
          description="Try clearing your search filter or create a preview project to test the validated form."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((project) => {
            const meta = PROJECT_STATUS_META[project.status];
            return (
              <Card
                key={project.id}
                className="flex flex-col justify-between transition-colors hover:border-olive/60"
              >
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    <Badge tone="beige">Sample</Badge>
                  </div>
                  <CardTitle className="mt-2">{project.name}</CardTitle>
                  <CardDescription>{project.clientName}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-graphite/90">
                    {project.description ?? 'No project description provided yet.'}
                  </p>
                  <div className="flex items-center justify-between border-t border-beige pt-3 text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Shield className="h-3.5 w-3.5 text-olive" aria-hidden="true" />
                      {project.activeScopeVersionId
                        ? 'Baseline locked (demo)'
                        : 'No baseline yet'}
                    </span>
                    <span>Updated {formatDateShort(project.updatedAt)}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CreateProjectDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreatedPreview={(created) => setProjects((prev) => [created, ...prev])}
      />
    </div>
  );
}
