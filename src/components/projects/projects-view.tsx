'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Calendar,
  FolderPlus,
  LayoutGrid,
  List,
  Search,
  Users,
} from 'lucide-react';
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
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { LoadingState } from '@/components/shared/loading-state';
import { CreateProjectDialog } from '@/components/projects/create-project-dialog';
import { useDebounce } from '@/hooks/use-debounce';
import {
  PROJECT_PRIORITY_META,
  PROJECT_STATUS_META,
  PROJECT_TYPE_LABELS,
} from '@/lib/constants/statuses';
import { formatDateShort } from '@/lib/utils/format';
import type { OrganizationMemberRecord } from '@/repositories/organizations/organization.repository';
import type { PaginatedProjectsResult, Project, ProjectStatus } from '@/types';
import type { OrgMemberRole } from '@/types/database';

interface ProjectsViewProps {
  initialResult: PaginatedProjectsResult;
  currentUserId: string;
  organizationRole: OrgMemberRole;
  orgMembers: OrganizationMemberRecord[];
  initialError?: string | null;
}

export function ProjectsView({
  initialResult,
  currentUserId,
  organizationRole,
  orgMembers,
  initialError = null,
}: ProjectsViewProps) {
  const router = useRouter();
  const [result, setResult] = React.useState<PaginatedProjectsResult>(initialResult);
  const [searchInput, setSearchInput] = React.useState('');
  const debouncedSearch = useDebounce(searchInput, 250);
  const [statusFilter, setStatusFilter] = React.useState<'all' | ProjectStatus>('all');
  const [sortBy, setSortBy] = React.useState<
    'updated_at' | 'created_at' | 'expected_deadline'
  >('updated_at');
  const [page, setPage] = React.useState(1);
  const [viewMode, setViewMode] = React.useState<'grid' | 'list'>('grid');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(initialError);
  const [createOpen, setCreateOpen] = React.useState(false);

  const hasMountedRef = React.useRef(false);
  const canCreate = organizationRole !== 'viewer';

  const fetchProjects = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        sortBy,
        page: String(page),
        pageSize: '9',
        includeArchived: statusFilter === 'archived' ? 'true' : 'false',
      });
      if (debouncedSearch.trim()) {
        params.set('search', debouncedSearch.trim());
      }

      const response = await fetch(`/api/projects?${params.toString()}`);
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload?.error?.message ?? 'Unable to load projects.');
        return;
      }
      setResult(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, sortBy, page]);

  React.useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    void fetchProjects();
  }, [fetchProjects]);

  const handleCreated = (project: Project) => {
    setCreateOpen(false);
    router.push(`/projects/${project.id}`);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <search className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative flex-1 sm:min-w-60 sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search by project or client..."
              aria-label="Search projects"
              className="pl-9"
            />
          </div>

          <div className="sm:w-40">
            <Select
              aria-label="Filter projects by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | ProjectStatus);
                setPage(1);
              }}
            >
              <option value="all">Active &amp; Open</option>
              <option value="draft">Draft</option>
              <option value="planning">Planning</option>
              <option value="active">Active</option>
              <option value="on_hold">On Hold</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </Select>
          </div>

          <div className="sm:w-44">
            <Select
              aria-label="Sort projects"
              value={sortBy}
              onChange={(e) => {
                setSortBy(
                  e.target.value as 'updated_at' | 'created_at' | 'expected_deadline',
                );
                setPage(1);
              }}
            >
              <option value="updated_at">Recently updated</option>
              <option value="created_at">Creation date</option>
              <option value="expected_deadline">Nearest deadline</option>
            </Select>
          </div>
        </search>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Layout view"
            className="inline-flex rounded-lg border border-beige bg-surface p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              aria-label="Grid view"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-ivory text-charcoal'
                  : 'text-muted hover:text-charcoal'
              }`}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              aria-label="List view"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-ivory text-charcoal'
                  : 'text-muted hover:text-charcoal'
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {canCreate ? (
            <Button onClick={() => setCreateOpen(true)}>
              <FolderPlus className="h-4 w-4" aria-hidden="true" />
              Create Project
            </Button>
          ) : null}
        </div>
      </div>

      {error ? (
        <ErrorState
          title="Unable to load projects"
          description={error}
          onRetry={() => void fetchProjects()}
        />
      ) : loading ? (
        <LoadingState
          title="Loading projects"
          description="Fetching organization projects from Supabase..."
        />
      ) : result.items.length === 0 ? (
        <EmptyState
          icon={FolderPlus}
          title={
            debouncedSearch || statusFilter !== 'all'
              ? 'No projects match your filters'
              : 'No projects in this workspace yet'
          }
          description={
            debouncedSearch || statusFilter !== 'all'
              ? 'Try adjusting your search query or status filter.'
              : 'Create your first project to organize client context, team members, and scope baselines.'
          }
          action={
            canCreate ? (
              <Button onClick={() => setCreateOpen(true)}>
                <FolderPlus className="h-4 w-4" aria-hidden="true" />
                Create Project
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {result.items.map((project) => {
            const statusMeta = PROJECT_STATUS_META[project.status];
            const priorityMeta = PROJECT_PRIORITY_META[project.priority];
            const typeLabel =
              PROJECT_TYPE_LABELS[project.projectType] ?? project.projectType;

            return (
              <Card
                key={project.id}
                className="flex flex-col justify-between transition-colors hover:border-olive/60"
              >
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    <Badge tone={priorityMeta.tone}>{priorityMeta.label}</Badge>
                  </div>
                  <CardTitle className="mt-2">
                    <Link
                      href={`/projects/${project.id}`}
                      className="inline-flex items-center gap-1 hover:underline underline-offset-4"
                    >
                      {project.name}
                      <ArrowUpRight className="h-4 w-4 text-muted" aria-hidden="true" />
                    </Link>
                  </CardTitle>
                  <CardDescription>
                    {project.clientName} · {typeLabel}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <p className="line-clamp-2 text-sm text-graphite/90">
                    {project.description || 'No project description added yet.'}
                  </p>

                  <div className="space-y-2 border-t border-beige pt-3 text-xs text-muted">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-olive" aria-hidden="true" />
                        Deadline: {formatDateShort(project.expectedDeadline)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 text-olive" aria-hidden="true" />
                        {project.members.length} member
                        {project.members.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    <p>Updated {formatDateShort(project.updatedAt)}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="overflow-x-auto pt-4">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <caption className="visually-hidden">Organization projects list</caption>
              <thead>
                <tr className="border-b border-beige text-xs uppercase tracking-wider text-muted">
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Project
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Client
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Type
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Status
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Deadline
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Team
                  </th>
                  <th scope="col" className="py-2.5 text-right font-medium">
                    Updated
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige">
                {result.items.map((project) => {
                  const statusMeta = PROJECT_STATUS_META[project.status];
                  const typeLabel =
                    PROJECT_TYPE_LABELS[project.projectType] ?? project.projectType;

                  return (
                    <tr key={project.id} className="hover:bg-ivory/40">
                      <td className="py-3.5 pr-4 font-medium text-charcoal">
                        <Link
                          href={`/projects/${project.id}`}
                          className="hover:underline underline-offset-4"
                        >
                          {project.name}
                        </Link>
                      </td>
                      <td className="py-3.5 pr-4 text-graphite">{project.clientName}</td>
                      <td className="py-3.5 pr-4 text-xs text-muted">{typeLabel}</td>
                      <td className="py-3.5 pr-4">
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-muted">
                        {formatDateShort(project.expectedDeadline)}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-graphite">
                        {project.members.length} assigned
                      </td>
                      <td className="py-3.5 text-right text-xs text-muted">
                        {formatDateShort(project.updatedAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {result.totalPages > 1 ? (
        <div className="flex items-center justify-between border-t border-beige pt-4 text-xs text-muted">
          <span>
            Showing page {result.page} of {result.totalPages} ({result.total} total)
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={page >= result.totalPages || loading}
              onClick={() => setPage((p) => Math.min(result.totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <CreateProjectDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        currentUserId={currentUserId}
        orgMembers={orgMembers}
        onCreated={handleCreated}
      />
    </div>
  );
}
