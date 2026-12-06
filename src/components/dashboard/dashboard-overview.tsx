import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderKanban,
  HelpCircle,
  ListChecks,
  MessagesSquare,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { StatCard } from '@/components/shared/stat-card';
import type { RequirementDashboardStats } from '@/types';

interface DashboardOverviewProps {
  totalProjects: number;
  activeProjects: number;
  totalMeetings: number;
  requirementStats: RequirementDashboardStats;
}

export function DashboardOverview({
  totalProjects,
  activeProjects,
  totalMeetings,
  requirementStats,
}: DashboardOverviewProps) {
  return (
    <div className="space-y-6">
      <section
        aria-label="Workspace requirement and scope intelligence metrics"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        <StatCard
          label="Total Extracted Requirements"
          value={requirementStats.total}
          hint="Live authorized database records"
          icon={ListChecks}
          accent="beige"
        />
        <StatCard
          label="Pending Human Review"
          value={requirementStats.pendingReview}
          hint="Awaiting internal reviewer verification"
          icon={Clock}
          accent="olive"
        />
        <StatCard
          label="Confirmed Requirements"
          value={requirementStats.confirmed}
          hint="Internally verified against evidence"
          icon={CheckCircle2}
          accent="sage"
        />
        <StatCard
          label="Rejected Requirements"
          value={requirementStats.rejected}
          hint="Declined or excluded during review"
          icon={XCircle}
          accent="beige"
        />
        <StatCard
          label="Unclear Requirements"
          value={requirementStats.unclear}
          hint="Ambiguous or missing client clarity"
          icon={HelpCircle}
          accent="olive"
        />
        <StatCard
          label="Contradictory Requirements"
          value={requirementStats.contradictory}
          hint="Conflicting evidence preserved for review"
          icon={AlertTriangle}
          accent="terracotta"
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-beige">
            <CardTitle>Organization Footprint</CardTitle>
            <CardDescription>
              Live workspace activity across projects and ingested meeting transcripts.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-4 pt-5 text-center">
            <div className="rounded-xl border border-beige bg-ivory/50 p-3">
              <p className="text-xs text-muted">Projects</p>
              <p className="mt-1 text-xl font-semibold text-charcoal">{totalProjects}</p>
            </div>
            <div className="rounded-xl border border-beige bg-ivory/50 p-3">
              <p className="text-xs text-muted">Active</p>
              <p className="mt-1 text-xl font-semibold text-charcoal">{activeProjects}</p>
            </div>
            <div className="rounded-xl border border-beige bg-ivory/50 p-3">
              <p className="text-xs text-muted">Meetings</p>
              <p className="mt-1 text-xl font-semibold text-charcoal">{totalMeetings}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-beige">
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Navigate directly to active ScopeGuard workflows.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-4">
            <Link href="/projects" className="block">
              <Button variant="default" className="w-full justify-between">
                <span className="inline-flex items-center gap-2">
                  <FolderKanban className="h-4 w-4" aria-hidden="true" />
                  Manage Organization Projects
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/meetings" className="block">
              <Button variant="secondary" className="w-full justify-between">
                <span className="inline-flex items-center gap-2">
                  <MessagesSquare className="h-4 w-4" aria-hidden="true" />
                  Ingest Meeting Transcripts
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/requirements" className="block">
              <Button variant="outline" className="w-full justify-between">
                <span className="inline-flex items-center gap-2">
                  <ListChecks className="h-4 w-4" aria-hidden="true" />
                  Review Requirements &amp; Evidence
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
