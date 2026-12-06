'use client';

import * as React from 'react';
import Link from 'next/link';
import { ListChecks, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyState } from '@/components/shared/empty-state';
import { RequirementDetailPanel } from '@/components/requirements/requirement-detail-panel';
import {
  APPROVAL_STATUS_META,
  REQUIREMENT_CATEGORY_LABELS,
  REQUIREMENT_STATUS_META,
} from '@/lib/constants/statuses';
import { formatConfidencePercent } from '@/lib/utils/format';
import type { Project, Requirement, RequirementDashboardStats } from '@/types';
import type { ApprovalStatus } from '@/types/database';
import type { RequirementCategorySlug } from '@/types/requirement';

interface RequirementsViewProps {
  initialItems: Requirement[];
  initialStats: RequirementDashboardStats;
  projects: Project[];
  canWrite: boolean;
  loadError?: string | null;
}

export function RequirementsView({
  initialItems,
  initialStats,
  projects,
  canWrite,
  loadError,
}: RequirementsViewProps) {
  const [items, setItems] = React.useState<Requirement[]>(initialItems);
  const [stats, setStats] = React.useState<RequirementDashboardStats>(initialStats);
  const [search, setSearch] = React.useState('');
  const [projectFilter, setProjectFilter] = React.useState('all');
  const [categoryFilter, setCategoryFilter] = React.useState('all');
  const [reviewFilter, setReviewFilter] = React.useState<'all' | ApprovalStatus>('all');
  const [selectedId, setSelectedId] = React.useState<string | null>(
    initialItems[0]?.id ?? null,
  );
  const [selectedDetail, setSelectedDetail] = React.useState<Requirement | null>(null);

  const projectMap = React.useMemo(() => {
    const map = new Map<string, Project>();
    projects.forEach((p) => map.set(p.id, p));
    return map;
  }, [projects]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((req) => {
      if (projectFilter !== 'all' && req.projectId !== projectFilter) return false;
      if (categoryFilter !== 'all' && req.category !== categoryFilter) return false;
      if (reviewFilter !== 'all' && req.humanReviewStatus !== reviewFilter) {
        return false;
      }
      if (!q) return true;
      return (
        req.code.toLowerCase().includes(q) ||
        req.title.toLowerCase().includes(q) ||
        req.description.toLowerCase().includes(q)
      );
    });
  }, [items, projectFilter, categoryFilter, reviewFilter, search]);

  const activeRequirement = React.useMemo(() => {
    const current = filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null;
    if (!current) return null;
    return selectedDetail?.id === current.id ? selectedDetail : current;
  }, [filtered, selectedId, selectedDetail]);

  React.useEffect(() => {
    if (!activeRequirement?.id) return;
    let cancelled = false;
    fetch(`/api/requirements/${activeRequirement.id}`, { cache: 'no-store' })
      .then(async (res) => {
        const payload = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok && payload.requirement) {
          setSelectedDetail(payload.requirement);
        }
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [activeRequirement?.id]);

  const handleUpdated = async (updated: Requirement) => {
    setSelectedDetail(updated);
    setItems((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    const res = await fetch('/api/requirements?pageSize=100', {
      cache: 'no-store',
    }).catch(() => null);
    if (res?.ok) {
      const json = await res.json().catch(() => ({}));
      if (Array.isArray(json.items)) setItems(json.items);
      if (json.stats) setStats(json.stats);
    }
  };

  return (
    <div className="space-y-6">
      {loadError ? (
        <div
          role="alert"
          className="rounded-xl border border-terracotta/50 bg-terracotta/10 px-4 py-3 text-xs text-charcoal"
        >
          {loadError}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Total Extracted
          </p>
          <p className="mt-1 text-xl font-semibold text-charcoal">{stats.total}</p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Pending Review
          </p>
          <p className="mt-1 text-xl font-semibold text-charcoal">
            {stats.pendingReview}
          </p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Confirmed
          </p>
          <p className="mt-1 text-xl font-semibold text-charcoal">{stats.confirmed}</p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Rejected
          </p>
          <p className="mt-1 text-xl font-semibold text-charcoal">{stats.rejected}</p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Unclear
          </p>
          <p className="mt-1 text-xl font-semibold text-charcoal">{stats.unclear}</p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Contradictory
          </p>
          <p className="mt-1 text-xl font-semibold text-terracotta">
            {stats.contradictory}
          </p>
        </div>
      </div>

      <search className="grid gap-3 rounded-xl border border-beige bg-surface p-4 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search across code, title, description..."
            aria-label="Search organization requirements"
            className="pl-9"
          />
        </div>

        <div className="md:col-span-3">
          <Select
            aria-label="Filter requirements by project"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="md:col-span-3">
          <Select
            aria-label="Filter requirements by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {Object.entries(REQUIREMENT_CATEGORY_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </Select>
        </div>

        <div className="md:col-span-2">
          <Select
            aria-label="Filter by review status"
            value={reviewFilter}
            onChange={(e) => setReviewFilter(e.target.value as 'all' | ApprovalStatus)}
          >
            <option value="all">All Reviews</option>
            <option value="pending_review">Pending Review</option>
            <option value="approved">Confirmed</option>
            <option value="rejected">Rejected</option>
          </Select>
        </div>
      </search>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No extracted requirements yet"
          description="Open any meeting with a completed transcript and run Gemini AI Requirement Extraction to populate verified requirements and verbatim quotes."
          action={
            <Link href="/meetings" className={buttonVariants({ variant: 'outline' })}>
              Go to Meetings
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-2">
            {filtered.map((req) => {
              const statusMeta = REQUIREMENT_STATUS_META[req.status];
              const reviewMeta = APPROVAL_STATUS_META[req.humanReviewStatus];
              const proj = projectMap.get(req.projectId);
              const isSelected = activeRequirement?.id === req.id;

              return (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => setSelectedId(req.id)}
                  className={`w-full cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                    isSelected
                      ? 'border-charcoal bg-surface shadow-xs'
                      : 'border-beige bg-surface hover:border-olive/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-olive">
                      {req.code}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      <Badge tone={reviewMeta.tone}>Review: {reviewMeta.label}</Badge>
                    </div>
                  </div>
                  <p className="mt-2 font-medium text-charcoal">{req.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">
                    {req.description}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                    <span>{proj ? proj.name : 'Project'}</span>
                    <span>
                      {req.evidenceCount ?? req.evidence?.length ?? 0} quote(s) ·{' '}
                      {formatConfidencePercent(req.aiConfidence)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-3">
            {activeRequirement ? (
              <RequirementDetailPanel
                key={activeRequirement.id}
                requirement={activeRequirement}
                canWrite={canWrite}
                onUpdated={(updated) => void handleUpdated(updated)}
              />
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
