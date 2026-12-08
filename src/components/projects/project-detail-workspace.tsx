'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Loader2,
  Mail,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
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
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ProjectMeetingsTab } from '@/components/meetings/project-meetings-tab';
import { ProjectRequirementsTab } from '@/components/requirements/project-requirements-tab';
import { ProjectDecisionsTab } from '@/components/decisions/project-decisions-tab';
import { ProjectScopeChangesTab } from '@/components/scope-changes/project-scope-changes-tab';
import { ProjectDeliverablesTab } from '@/components/deliverables/project-deliverables-tab';
import { ProjectActionItemsTab } from '@/components/action-items/project-action-items-tab';
import { ProjectBriefTab } from '@/components/shared/project-brief-tab';
import type { Meeting } from '@/types';
import {
  ALLOWED_PROJECT_STATUS_TRANSITIONS,
  PROJECT_MEMBER_ROLE_LABELS,
  PROJECT_PRIORITY_META,
  PROJECT_STATUS_META,
  PROJECT_TYPE_LABELS,
} from '@/lib/constants/statuses';
import { formatDateShort } from '@/lib/utils/format';
import { updateProjectSchema, type UpdateProjectSchema } from '@/lib/validations/project';
import type { OrganizationMemberRecord } from '@/repositories/organizations/organization.repository';
import type { Project } from '@/types';
import type { OrgMemberRole, ProjectMemberRole, ProjectStatus } from '@/types/database';

type WorkspaceTabId =
  | 'overview'
  | 'meetings'
  | 'requirements'
  | 'decisions'
  | 'scope-changes'
  | 'deliverables'
  | 'action-items'
  | 'project-brief'
  | 'settings';

const WORKSPACE_TABS: Array<{
  id: WorkspaceTabId;
  label: string;
  plannedStep?: string;
  summary?: string;
}> = [
  { id: 'overview', label: 'Overview' },
  {
    id: 'meetings',
    label: 'Meetings',
  },
  {
    id: 'requirements',
    label: 'Requirements',
  },
  {
    id: 'decisions',
    label: 'Decisions',
    plannedStep: 'Step 7',
    summary:
      'Chronological decision ledger tracking active, superseded, and revoked agreements tied to project meetings.',
  },
  {
    id: 'scope-changes',
    label: 'Scope Changes',
    plannedStep: 'Step 8',
    summary:
      'Compare incoming client requests against immutable scope baselines and classify deltas.',
  },
  {
    id: 'deliverables',
    label: 'Deliverables',
    plannedStep: 'Step 9',
    summary:
      'Track committed project deliverables and verifiable acceptance criteria linked to requirements.',
  },
  {
    id: 'action-items',
    label: 'Action Items',
    plannedStep: 'Step 9',
    summary: 'Track follow-up action items, assignees, due dates, and completion status.',
  },
  {
    id: 'project-brief',
    label: 'Project Brief',
    plannedStep: 'Step 9',
    summary:
      'Living project brief uniting overview, requirements, deliverables, gaps, and client clarification questions.',
  },
  { id: 'settings', label: 'Settings' },
];

interface ProjectDetailWorkspaceProps {
  initialProject: Project;
  orgMembers: OrganizationMemberRecord[];
  currentUserId: string;
  organizationRole: OrgMemberRole;
  initialTab?: string;
}

const VALID_TAB_IDS = new Set<WorkspaceTabId>([
  'overview',
  'meetings',
  'requirements',
  'decisions',
  'scope-changes',
  'deliverables',
  'action-items',
  'project-brief',
  'settings',
]);

export function ProjectDetailWorkspace({
  initialProject,
  orgMembers,
  currentUserId,
  organizationRole,
  initialTab,
}: ProjectDetailWorkspaceProps) {
  const router = useRouter();
  const [project, setProject] = React.useState<Project>(initialProject);
  const resolvedInitialTab: WorkspaceTabId =
    initialTab && VALID_TAB_IDS.has(initialTab as WorkspaceTabId)
      ? (initialTab as WorkspaceTabId)
      : 'overview';
  const [activeTab, setActiveTab] = React.useState<WorkspaceTabId>(resolvedInitialTab);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [actionNotice, setActionNotice] = React.useState<string | null>(null);
  const [busyAction, setBusyAction] = React.useState<string | null>(null);

  // Team assignment state in Settings tab
  const [assignUserId, setAssignUserId] = React.useState<string>('');
  const [assignRole, setAssignRole] = React.useState<ProjectMemberRole>('editor');
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const currentMemberRecord = project.members.find((m) => m.userId === currentUserId);
  const isProjectAdmin =
    organizationRole === 'owner' ||
    organizationRole === 'admin' ||
    project.ownerUserId === currentUserId ||
    project.createdBy === currentUserId ||
    currentMemberRecord?.role === 'lead';

  const canEdit =
    isProjectAdmin ||
    (organizationRole === 'member' &&
      (!currentMemberRecord || currentMemberRecord.role === 'editor'));

  const validNextStatuses = React.useMemo(() => {
    const allowed = ALLOWED_PROJECT_STATUS_TRANSITIONS[project.status] ?? [];
    return allowed.filter((status) => {
      if (status === 'archived' || project.status === 'archived') {
        return isProjectAdmin;
      }
      return canEdit;
    });
  }, [project.status, isProjectAdmin, canEdit]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(updateProjectSchema),
    mode: 'onBlur',
    defaultValues: {
      name: project.name,
      description: project.description ?? '',
      clientName: project.clientName,
      clientContactEmail: project.clientContactEmail ?? '',
      projectType: project.projectType as UpdateProjectSchema['projectType'],
      status: project.status,
      startDate: project.startDate ?? '',
      expectedDeadline: project.expectedDeadline ?? '',
      estimatedBudget:
        project.estimatedBudget === null ? '' : String(project.estimatedBudget),
      currency: project.currency as UpdateProjectSchema['currency'],
      priority: project.priority,
      ownerUserId: project.ownerUserId ?? undefined,
      goals: project.goals ?? '',
      notes: project.notes ?? '',
      progressPercent: project.progressPercent,
    },
  });

  const handleSaveSettings = async (values: UpdateProjectSchema) => {
    setActionError(null);
    setActionNotice(null);
    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setActionError(payload?.error?.message ?? 'Unable to update project.');
        return;
      }
      setProject(payload.project);
      setActionNotice('Project settings saved.');
      router.refresh();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update project.');
    }
  };

  const handleStatusChange = async (nextStatus: ProjectStatus) => {
    setActionError(null);
    setActionNotice(null);
    setBusyAction(`status:${nextStatus}`);
    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setActionError(payload?.error?.message ?? 'Unable to update status.');
        return;
      }
      setProject(payload.project);
      setActionNotice(
        `Project status updated to ${PROJECT_STATUS_META[nextStatus].label}.`,
      );
      router.refresh();
    } finally {
      setBusyAction(null);
    }
  };

  const handleAssignMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignUserId) return;
    setActionError(null);
    setActionNotice(null);
    setBusyAction('assign-member');

    try {
      const response = await fetch(`/api/projects/${project.id}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: assignUserId, role: assignRole }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setActionError(payload?.error?.message ?? 'Unable to assign member.');
        return;
      }

      const refreshed = await fetch(`/api/projects/${project.id}`);
      if (refreshed.ok) {
        const refData = await refreshed.json();
        setProject(refData.project);
      }
      setAssignUserId('');
      setActionNotice('Project member updated.');
      router.refresh();
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    setActionError(null);
    setActionNotice(null);
    setBusyAction(`remove:${userId}`);

    try {
      const response = await fetch(`/api/projects/${project.id}/members`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setActionError(payload?.error?.message ?? 'Unable to remove member.');
        return;
      }

      setProject((prev) => ({
        ...prev,
        members: prev.members.filter((m) => m.userId !== userId),
      }));
      setActionNotice('Member removed from project.');
      router.refresh();
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteProject = async () => {
    setActionError(null);
    setBusyAction('delete-project');
    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: 'DELETE',
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setActionError(
          payload?.error?.message ??
            'Unable to delete project. Archive it instead to protect history.',
        );
        setConfirmDelete(false);
        return;
      }
      router.push('/projects');
      router.refresh();
    } finally {
      setBusyAction(null);
    }
  };

  const statusMeta = PROJECT_STATUS_META[project.status];
  const priorityMeta = PROJECT_PRIORITY_META[project.priority];
  const typeLabel = PROJECT_TYPE_LABELS[project.projectType] ?? project.projectType;
  const [projectMeetings, setProjectMeetings] = React.useState<Meeting[]>([]);

  React.useEffect(() => {
    if (
      activeTab !== 'decisions' &&
      activeTab !== 'scope-changes' &&
      activeTab !== 'action-items'
    ) {
      return;
    }
    let cancelled = false;
    fetch(`/api/projects/${project.id}/meetings?pageSize=50`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!cancelled && res.ok && Array.isArray(json.items)) {
          setProjectMeetings(json.items);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [activeTab, project.id]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border-2 border-charcoal bg-surface p-5 shadow-editorial">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2.5">
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-muted hover:text-charcoal"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Projects
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-charcoal sm:text-3xl">
                {project.name}
              </h1>
              <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
              <Badge tone={priorityMeta.tone}>Priority: {priorityMeta.label}</Badge>
              <Badge tone={project.activeScopeVersionId ? 'lavender' : 'beige'}>
                {project.activeScopeVersionId ? 'Baseline Locked' : 'No Baseline Yet'}
              </Badge>
            </div>
            <p className="text-sm text-graphite">
              Client:{' '}
              <span className="font-bold text-charcoal">{project.clientName}</span> ·{' '}
              {typeLabel} ·{' '}
              <span className="font-mono text-xs text-muted">
                {project.members?.length ?? 0} member(s)
              </span>
            </p>
          </div>

          {isProjectAdmin ? (
            <div className="flex shrink-0 flex-wrap gap-2">
              {project.status === 'archived' ? (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busyAction !== null}
                  onClick={() => handleStatusChange('active')}
                >
                  <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                  Restore Project
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busyAction !== null}
                  onClick={() => handleStatusChange('archived')}
                >
                  <Archive className="h-4 w-4" aria-hidden="true" />
                  Archive
                </Button>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <nav
        aria-label="Project sections"
        className="flex gap-2 overflow-x-auto border-b-2 border-charcoal pb-3"
      >
        {WORKSPACE_TABS.map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={selected ? 'page' : undefined}
              className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-bold transition-all cursor-pointer ${
                selected
                  ? 'border-2 border-charcoal bg-lavender text-charcoal shadow-editorial-sm'
                  : 'border-2 border-transparent text-graphite hover:border-charcoal/30 hover:bg-surface hover:text-charcoal'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {actionError ? (
        <div
          role="alert"
          className="rounded-xl border border-terracotta/50 bg-terracotta/15 px-4 py-3 text-sm text-charcoal"
        >
          {actionError}
        </div>
      ) : null}

      {actionNotice ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-olive/35 bg-sage/50 px-4 py-3 text-sm text-charcoal"
        >
          <CheckCircle2 className="h-4 w-4 text-olive" aria-hidden="true" />
          <span>{actionNotice}</span>
        </div>
      ) : null}

      {activeTab === 'overview' ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="pt-5">
                <p className="text-xs uppercase tracking-wider text-muted">Status</p>
                <div className="mt-2">
                  <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                </div>
                <p className="mt-2 text-xs text-muted">Priority: {priorityMeta.label}</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-5">
                <p className="text-xs uppercase tracking-wider text-muted">Timeline</p>
                <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-charcoal">
                  <Calendar className="h-4 w-4 text-olive" aria-hidden="true" />
                  {formatDateShort(project.expectedDeadline)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Start: {formatDateShort(project.startDate)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-5">
                <p className="text-xs uppercase tracking-wider text-muted">Progress</p>
                <p className="mt-2 text-xl font-semibold text-charcoal">
                  {project.progressPercent}%
                </p>
                <div
                  role="progressbar"
                  aria-valuenow={project.progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Project completion progress"
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-ivory"
                >
                  <div
                    className="h-full rounded-full bg-olive transition-all"
                    style={{ width: `${project.progressPercent}%` }}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-5">
                <p className="text-xs uppercase tracking-wider text-muted">
                  Project Owner
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-charcoal">
                  <UserCheck className="h-4 w-4 text-olive" aria-hidden="true" />
                  {project.ownerName || project.ownerEmail || 'Unassigned'}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Budget:{' '}
                  {project.estimatedBudget !== null
                    ? `${project.currency} ${project.estimatedBudget.toLocaleString()}`
                    : 'Not specified'}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="border-b border-beige">
                <CardTitle>Project Summary &amp; Goals</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5 pt-5 text-sm text-graphite">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Description
                  </p>
                  <p className="mt-1.5 whitespace-pre-line">
                    {project.description || 'No description provided yet.'}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Project Goals
                  </p>
                  <p className="mt-1.5 whitespace-pre-line">
                    {project.goals || 'No project goals recorded yet.'}
                  </p>
                </div>

                {project.notes ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Additional Notes
                    </p>
                    <p className="mt-1.5 whitespace-pre-line">{project.notes}</p>
                  </div>
                ) : null}
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader className="border-b border-beige">
                  <CardTitle>Client Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2.5 pt-4 text-sm">
                  <p className="font-medium text-charcoal">{project.clientName}</p>
                  <p className="flex items-center gap-1.5 text-xs text-muted">
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    {project.clientContactEmail || 'No contact email added'}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="border-b border-beige">
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-olive" aria-hidden="true" />
                    Assigned Team ({project.members.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-beige pt-2">
                  {project.members.length === 0 ? (
                    <p className="py-3 text-xs text-muted">
                      No project-specific members assigned yet.
                    </p>
                  ) : (
                    project.members.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between gap-2 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-charcoal">
                            {member.fullName || member.email}
                          </p>
                          <p className="truncate text-muted">{member.email}</p>
                        </div>
                        <Badge tone="beige">
                          {PROJECT_MEMBER_ROLE_LABELS[member.role]}
                        </Badge>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      ) : activeTab === 'settings' ? (
        <div className="space-y-6">
          <Card>
            <CardHeader className="border-b border-beige">
              <CardTitle>Project Details &amp; Status</CardTitle>
              <CardDescription>
                {canEdit
                  ? 'Update project metadata, timeline, progress, and lifecycle status.'
                  : 'View-only access. Contact a project lead or organization admin to edit.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-5">
              <form
                onSubmit={handleSubmit(handleSaveSettings)}
                noValidate
                className="space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-name">Project name</Label>
                    <Input
                      id="edit-name"
                      disabled={!canEdit}
                      aria-invalid={Boolean(errors.name)}
                      {...register('name')}
                    />
                    {errors.name ? (
                      <p role="alert" className="text-xs text-terracotta">
                        {errors.name.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-client">Client name</Label>
                    <Input
                      id="edit-client"
                      disabled={!canEdit}
                      aria-invalid={Boolean(errors.clientName)}
                      {...register('clientName')}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-client-email">Client contact email</Label>
                    <Input
                      id="edit-client-email"
                      type="email"
                      disabled={!canEdit}
                      {...register('clientContactEmail')}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-type">Project type</Label>
                    <Select
                      id="edit-type"
                      disabled={!canEdit}
                      {...register('projectType')}
                    >
                      <option value="software_delivery">Software Delivery</option>
                      <option value="web_platform">Web Platform</option>
                      <option value="mobile_app">Mobile Application</option>
                      <option value="saas_mvp">SaaS MVP</option>
                      <option value="enterprise_integration">
                        Enterprise Integration
                      </option>
                      <option value="design_system">Design &amp; Product</option>
                      <option value="consulting">Advisory &amp; Discovery</option>
                      <option value="other">Other</option>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-status">Status</Label>
                    <Select id="edit-status" disabled={!canEdit} {...register('status')}>
                      <option value={project.status}>
                        {PROJECT_STATUS_META[project.status].label} (Current)
                      </option>
                      {validNextStatuses.map((status) => (
                        <option key={status} value={status}>
                          {PROJECT_STATUS_META[status].label}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-priority">Priority</Label>
                    <Select
                      id="edit-priority"
                      disabled={!canEdit}
                      {...register('priority')}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-start">Start date</Label>
                    <Input
                      id="edit-start"
                      type="date"
                      disabled={!canEdit}
                      {...register('startDate')}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-deadline">Expected deadline</Label>
                    <Input
                      id="edit-deadline"
                      type="date"
                      disabled={!canEdit}
                      aria-invalid={Boolean(errors.expectedDeadline)}
                      {...register('expectedDeadline')}
                    />
                    {errors.expectedDeadline ? (
                      <p role="alert" className="text-xs text-terracotta">
                        {errors.expectedDeadline.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="edit-budget">Estimated budget</Label>
                    <Input
                      id="edit-budget"
                      type="number"
                      min="0"
                      step="0.01"
                      disabled={!canEdit}
                      {...register('estimatedBudget')}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-currency">Currency</Label>
                      <Select
                        id="edit-currency"
                        disabled={!canEdit}
                        {...register('currency')}
                      >
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="GBP">GBP</option>
                        <option value="INR">INR</option>
                        <option value="CAD">CAD</option>
                        <option value="AUD">AUD</option>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="edit-progress">Progress (%)</Label>
                      <Input
                        id="edit-progress"
                        type="number"
                        min="0"
                        max="100"
                        disabled={!canEdit}
                        {...register('progressPercent')}
                      />
                    </div>
                  </div>

                  {isProjectAdmin ? (
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="edit-owner">Project owner</Label>
                      <Select id="edit-owner" {...register('ownerUserId')}>
                        {orgMembers.map((member) => (
                          <option key={member.userId} value={member.userId}>
                            {member.fullName || member.email} ({member.role})
                          </option>
                        ))}
                      </Select>
                    </div>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="edit-description">Description</Label>
                  <Textarea
                    id="edit-description"
                    rows={3}
                    disabled={!canEdit}
                    {...register('description')}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-goals">Project goals</Label>
                    <Textarea
                      id="edit-goals"
                      rows={2}
                      disabled={!canEdit}
                      {...register('goals')}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="edit-notes">Additional notes</Label>
                    <Textarea
                      id="edit-notes"
                      rows={2}
                      disabled={!canEdit}
                      {...register('notes')}
                    />
                  </div>
                </div>

                {canEdit ? (
                  <div className="flex justify-end border-t border-beige pt-4">
                    <Button type="submit" disabled={isSubmitting}>
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          Saving...
                        </>
                      ) : (
                        'Save Project Changes'
                      )}
                    </Button>
                  </div>
                ) : null}
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-beige">
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-olive" aria-hidden="true" />
                Project Team Members
              </CardTitle>
              <CardDescription>
                Assign organization members with project-specific roles (`lead`, `editor`,
                or `viewer`).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5 pt-5">
              {isProjectAdmin ? (
                <form
                  onSubmit={handleAssignMember}
                  className="grid gap-3 sm:grid-cols-[1fr_11rem_auto] sm:items-end"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="assign-member-select">Organization member</Label>
                    <Select
                      id="assign-member-select"
                      value={assignUserId}
                      onChange={(e) => setAssignUserId(e.target.value)}
                    >
                      <option value="">Select member...</option>
                      {orgMembers.map((m) => (
                        <option key={m.userId} value={m.userId}>
                          {m.fullName || m.email} ({m.role})
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="assign-role-select">Project role</Label>
                    <Select
                      id="assign-role-select"
                      value={assignRole}
                      onChange={(e) => setAssignRole(e.target.value as ProjectMemberRole)}
                    >
                      <option value="editor">Editor</option>
                      <option value="viewer">Viewer</option>
                      <option value="lead">Project Lead</option>
                    </Select>
                  </div>

                  <Button
                    type="submit"
                    disabled={!assignUserId || busyAction === 'assign-member'}
                  >
                    Assign Member
                  </Button>
                </form>
              ) : null}

              <div className="divide-y divide-beige">
                {project.members.map((member) => {
                  const isOwner = project.ownerUserId === member.userId;
                  return (
                    <div
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-charcoal">
                          {member.fullName || member.email}
                          {isOwner ? (
                            <span className="ml-2 text-xs font-normal text-muted">
                              (Project Owner)
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-muted">{member.email}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <Badge tone="beige">
                          {PROJECT_MEMBER_ROLE_LABELS[member.role]}
                        </Badge>
                        {isProjectAdmin && !isOwner ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="terracotta"
                            disabled={busyAction !== null}
                            onClick={() => handleRemoveMember(member.userId)}
                          >
                            Remove
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {isProjectAdmin ? (
            <Card className="border-terracotta/45">
              <CardHeader className="border-b border-beige">
                <CardTitle className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-terracotta" aria-hidden="true" />
                  Archive &amp; Safe Deletion
                </CardTitle>
                <CardDescription>
                  Archiving preserves all meeting transcripts, requirements, decisions,
                  and scope history. Permanent deletion is blocked whenever project
                  history exists.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-5">
                {project.status === 'archived' ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={busyAction !== null}
                    onClick={() => handleStatusChange('active')}
                  >
                    <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                    Restore Archived Project
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busyAction !== null}
                    onClick={() => handleStatusChange('archived')}
                  >
                    <Archive className="h-4 w-4" aria-hidden="true" />
                    Archive Project
                  </Button>
                )}

                {!confirmDelete ? (
                  <Button
                    type="button"
                    variant="terracotta"
                    disabled={busyAction !== null}
                    onClick={() => setConfirmDelete(true)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Delete Empty Project
                  </Button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-charcoal">
                      Confirm permanent delete (only succeeds if empty)?
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setConfirmDelete(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="terracotta"
                      disabled={busyAction === 'delete-project'}
                      onClick={handleDeleteProject}
                    >
                      Confirm Delete
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>
      ) : activeTab === 'meetings' ? (
        <ProjectMeetingsTab
          projectId={project.id}
          canWrite={canEdit}
          canDelete={isProjectAdmin}
        />
      ) : activeTab === 'requirements' ? (
        <ProjectRequirementsTab projectId={project.id} canWrite={canEdit} />
      ) : activeTab === 'decisions' ? (
        <ProjectDecisionsTab
          project={project}
          meetings={projectMeetings}
          canWrite={canEdit}
        />
      ) : activeTab === 'scope-changes' ? (
        <ProjectScopeChangesTab
          project={project}
          meetings={projectMeetings}
          canWrite={canEdit}
        />
      ) : activeTab === 'deliverables' ? (
        <ProjectDeliverablesTab project={project} canWrite={canEdit} />
      ) : activeTab === 'action-items' ? (
        <ProjectActionItemsTab
          project={project}
          meetings={projectMeetings}
          canWrite={canEdit}
        />
      ) : activeTab === 'project-brief' ? (
        <ProjectBriefTab project={project} canWrite={canEdit} />
      ) : null}
    </div>
  );
}
