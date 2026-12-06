'use client';

import * as React from 'react';
import Link from 'next/link';
import { ListChecks, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyState } from '@/components/shared/empty-state';
import { ErrorState } from '@/components/shared/error-state';
import { LoadingState } from '@/components/shared/loading-state';
import { RequirementDetailPanel } from '@/components/requirements/requirement-detail-panel';
import { useDebounce } from '@/hooks/use-debounce';
import {
  APPROVAL_STATUS_META,
  REQUIREMENT_CATEGORY_LABELS,
  REQUIREMENT_EXTRACTION_STATUS_META,
  REQUIREMENT_STATUS_META,
} from '@/lib/constants/statuses';
import { formatConfidencePercent } from '@/lib/utils/format';
import type { PaginatedRequirementsResult, Requirement } from '@/types';
import type { ApprovalStatus, RequirementExtractionStatus } from '@/types/database';
import type { RequirementCategorySlug } from '@/types/requirement';

interface ProjectRequirementsTabProps {
  projectId: string;
  canWrite: boolean;
}

const INITIAL_STATS = {
  total: 0,
  pendingReview: 0,
  confirmed: 0,
  rejected: 0,
  unclear: 0,
  contradictory: 0,
};

export function ProjectRequirementsTab({
  projectId,
  canWrite,
}: ProjectRequirementsTabProps) {
  const [result, setResult] = React.useState<PaginatedRequirementsResult>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 25,
    totalPages: 1,
    stats: INITIAL_STATS,
  });
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = React.useState<Requirement | null>(null);

  const [search, setSearch] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState('all');
  const [reviewFilter, setReviewFilter] = React.useState<ApprovalStatus | 'all'>('all');
  const [extractionFilter, setExtractionFilter] = React.useState<
    RequirementExtractionStatus | 'all'
  >('all');
  const [sortBy, setSortBy] = React.useState<
    'newest' | 'confidence_desc' | 'code_asc' | 'review_status'
  >('newest');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  const debouncedSearch = useDebounce(search, 250);

  const triggerReload = React.useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadNonce((n) => n + 1);
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (categoryFilter !== 'all') params.set('category', categoryFilter);
    if (reviewFilter !== 'all') params.set('reviewStatus', reviewFilter);
    if (extractionFilter !== 'all') {
      params.set('extractionStatus', extractionFilter);
    }
    params.set('sortBy', sortBy);

    fetch(`/api/projects/${projectId}/requirements?${params.toString()}`, {
      cache: 'no-store',
    })
      .then(async (res) => {
        const payload = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (!res.ok) {
          setError(payload?.error?.message ?? 'Unable to load project requirements.');
          return;
        }
        setError(null);
        setResult(payload);
        const items = Array.isArray(payload.items)
          ? (payload.items as Requirement[])
          : [];
        if (items.length > 0) {
          const current = items.find((r) => r.id === selectedId) ?? items[0];
          if (current) setSelectedId(current.id);
        } else {
          setSelectedId(null);
          setSelectedDetail(null);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Network error loading project requirements.',
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    projectId,
    debouncedSearch,
    categoryFilter,
    reviewFilter,
    extractionFilter,
    sortBy,
    reloadNonce,
    selectedId,
  ]);

  // Fetch full detail including audit reviews whenever selected requirement changes
  React.useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;

    fetch(`/api/requirements/${selectedId}`, { cache: 'no-store' })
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
  }, [selectedId]);

  const activeRequirement =
    selectedDetail?.id === selectedId
      ? selectedDetail
      : (result.items.find((r) => r.id === selectedId) ?? null);

  const handleUpdatedRequirement = (updated: Requirement) => {
    setSelectedDetail(updated);
    triggerReload();
  };

  return (
    <div className="space-y-6">
      {/* Live Project Requirement Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Total
          </p>
          <p className="mt-1 text-xl font-semibold text-charcoal">{result.stats.total}</p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Pending Review
          </p>
          <p className="mt-1 text-xl font-semibold text-charcoal">
            {result.stats.pendingReview}
          </p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Confirmed
          </p>
          <p className="mt-1 text-xl font-semibold text-charcoal">
            {result.stats.confirmed}
          </p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Rejected
          </p>
          <p className="mt-1 text-xl font-semibold text-charcoal">
            {result.stats.rejected}
          </p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Unclear
          </p>
          <p className="mt-1 text-xl font-semibold text-charcoal">
            {result.stats.unclear}
          </p>
        </div>
        <div className="rounded-xl border border-beige bg-surface p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Contradictory
          </p>
          <p className="mt-1 text-xl font-semibold text-terracotta">
            {result.stats.contradictory}
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="grid gap-3 rounded-xl border border-beige bg-surface p-4 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by REQ code, title, or description..."
            aria-label="Search requirements"
            className="pl-9"
          />
        </div>

        <div className="md:col-span-3">
          <Select
            aria-label="Filter by category"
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
            aria-label="Filter by human review status"
            value={reviewFilter}
            onChange={(e) => setReviewFilter(e.target.value as ApprovalStatus | 'all')}
          >
            <option value="all">All Reviews</option>
            <option value="pending_review">Pending Review</option>
            <option value="approved">Confirmed</option>
            <option value="rejected">Rejected</option>
          </Select>
        </div>

        <div className="md:col-span-3 flex gap-2">
          <Select
            aria-label="Filter by AI signal"
            value={extractionFilter}
            onChange={(e) =>
              setExtractionFilter(e.target.value as RequirementExtractionStatus | 'all')
            }
          >
            <option value="all">All AI Signals</option>
            {Object.entries(REQUIREMENT_EXTRACTION_STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Sort requirements"
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as
                  'newest' | 'confidence_desc' | 'code_asc' | 'review_status',
              )
            }
          >
            <option value="newest">Newest</option>
            <option value="confidence_desc">Highest Confidence</option>
            <option value="code_asc">Code (A-Z)</option>
            <option value="review_status">Review Status</option>
          </Select>
        </div>
      </div>

      {loading ? (
        <LoadingState title="Loading extracted requirements..." />
      ) : error ? (
        <ErrorState
          title="Unable to load requirements"
          description={error}
          onRetry={triggerReload}
        />
      ) : result.items.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No extracted requirements match this filter"
          description="Open any completed meeting transcript inside the Meetings tab and click Analyze Transcript to extract verified requirements with Gemini."
          action={
            <Link
              href={`/projects/${projectId}?tab=meetings`}
              className={buttonVariants({ variant: 'outline' })}
            >
              Go to Project Meetings
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-2">
            {result.items.map((req) => {
              const statusMeta = REQUIREMENT_STATUS_META[req.status];
              const reviewMeta = APPROVAL_STATUS_META[req.humanReviewStatus];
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
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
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
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                    <span>
                      {REQUIREMENT_CATEGORY_LABELS[
                        req.category as RequirementCategorySlug
                      ] ?? req.category}
                    </span>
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
                onUpdated={handleUpdatedRequirement}
              />
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
