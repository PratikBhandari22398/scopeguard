import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  FolderKanban,
  GitCompareArrows,
  Layers,
  MessagesSquare,
  Scale,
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
import { DemoBanner } from '@/components/shared/demo-banner';
import { StatCard } from '@/components/shared/stat-card';
import {
  DECISION_STATUS_META,
  PROJECT_STATUS_META,
  SCOPE_CHANGE_CLASSIFICATION_META,
} from '@/lib/constants/statuses';
import {
  DEMO_DECISIONS,
  DEMO_MEETINGS,
  DEMO_PROJECTS,
  DEMO_REQUIREMENTS,
  DEMO_SCOPE_CHANGES,
} from '@/lib/data/demo-data';
import { formatDateShort } from '@/lib/utils/format';

export function DashboardOverview() {
  const totalProjects = DEMO_PROJECTS.length;
  const activeProjects = DEMO_PROJECTS.filter((p) => p.status === 'active').length;
  const pendingReviews = DEMO_REQUIREMENTS.filter(
    (r) => r.humanReviewStatus === 'pending_review',
  ).length;
  const scopeChangesCount = DEMO_SCOPE_CHANGES.length;

  return (
    <div className="space-y-6">
      <DemoBanner />

      <section
        aria-label="Workspace summary metrics"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <StatCard
          label="Total Projects"
          value={totalProjects}
          hint="Sample workspace count"
          icon={FolderKanban}
          accent="beige"
        />
        <StatCard
          label="Active Projects"
          value={activeProjects}
          hint="Currently tracking baselines"
          icon={Layers}
          accent="sage"
        />
        <StatCard
          label="Pending Reviews"
          value={pendingReviews}
          hint="Requirements awaiting human review"
          icon={Clock}
          accent="olive"
        />
        <StatCard
          label="Scope Changes"
          value={scopeChangesCount}
          hint="Detected baseline deltas (demo)"
          icon={GitCompareArrows}
          accent="terracotta"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-beige">
            <div>
              <CardTitle>Recent Projects (Sample)</CardTitle>
              <CardDescription>
                Structured workspaces protecting client baselines and project memory.
              </CardDescription>
            </div>
            <Link href="/projects">
              <Button variant="outline" size="sm">
                View all
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-beige pt-2">
            {DEMO_PROJECTS.map((project) => {
              const statusMeta = PROJECT_STATUS_META[project.status];
              return (
                <div
                  key={project.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-charcoal">{project.name}</p>
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    </div>
                    <p className="text-sm text-muted">
                      Client: {project.clientName} · Updated{' '}
                      {formatDateShort(project.updatedAt)}
                    </p>
                  </div>
                  <Link
                    href="/projects"
                    className="text-xs font-medium text-graphite underline-offset-4 hover:text-charcoal hover:underline"
                  >
                    Inspect workspace
                  </Link>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-beige">
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Jump directly to foundation modules and preview workflows.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-4">
            <Link href="/projects" className="block">
              <Button variant="default" className="w-full justify-between">
                <span>Create Project (Preview Form)</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/meetings" className="block">
              <Button variant="secondary" className="w-full justify-between">
                <span>Upload Meeting Transcript</span>
                <MessagesSquare className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/scope-changes" className="block">
              <Button variant="outline" className="w-full justify-between">
                <span>Review Scope Deltas</span>
                <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/project-brief" className="block">
              <Button variant="outline" className="w-full justify-between">
                <span>Open Living Project Brief</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-beige">
            <CardTitle>Recent Scope &amp; Meeting Activity (Sample)</CardTitle>
            <CardDescription>
              Latest sample transcript uploads and baseline comparisons.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-beige pt-2">
            {DEMO_SCOPE_CHANGES.map((change) => {
              const meta = SCOPE_CHANGE_CLASSIFICATION_META[change.classification];
              return (
                <div key={change.id} className="flex items-start gap-3 py-3.5">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-terracotta"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-charcoal">{change.title}</p>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>
                    <p className="text-xs text-muted">
                      Source: {change.sourceMeetingTitle ?? 'Sample source'} ·{' '}
                      {formatDateShort(change.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })}
            {DEMO_MEETINGS.slice(0, 1).map((meeting) => (
              <div key={meeting.id} className="flex items-start gap-3 py-3.5">
                <MessagesSquare
                  className="mt-0.5 h-4 w-4 shrink-0 text-olive"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-medium text-charcoal">{meeting.title}</p>
                  <p className="text-xs text-muted">
                    {meeting.summary ?? 'Demo meeting entry'}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-beige">
            <CardTitle>Pending &amp; Active Decisions (Sample)</CardTitle>
            <CardDescription>
              Chronological decision memory records protecting scope context.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y divide-beige pt-2">
            {DEMO_DECISIONS.map((decision) => {
              const meta = DECISION_STATUS_META[decision.status];
              return (
                <div key={decision.id} className="flex items-start gap-3 py-3.5">
                  <Scale
                    className="mt-0.5 h-4 w-4 shrink-0 text-olive"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-charcoal">
                        {decision.title}
                      </p>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>
                    <p className="text-xs text-graphite/90">{decision.rationale}</p>
                    <p className="text-xs text-muted">
                      {decision.meetingTitle} · {formatDateShort(decision.decidedAt)}
                    </p>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
