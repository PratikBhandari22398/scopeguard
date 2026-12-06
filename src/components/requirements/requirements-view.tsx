'use client';

import * as React from 'react';
import { FileSearch, Quote, ShieldCheck, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { DemoBanner } from '@/components/shared/demo-banner';
import {
  APPROVAL_STATUS_META,
  EVIDENCE_AVAILABILITY_META,
  REQUIREMENT_STATUS_META,
} from '@/lib/constants/statuses';
import { DEMO_REQUIREMENTS } from '@/lib/data/demo-data';
import { formatConfidencePercent, formatDateShort } from '@/lib/utils/format';
import type { RequirementStatus } from '@/types';

export function RequirementsView() {
  const [statusFilter, setStatusFilter] = React.useState<'all' | RequirementStatus>(
    'all',
  );
  const [categoryFilter, setCategoryFilter] = React.useState<string>('all');
  const [selectedId, setSelectedId] = React.useState<string>(
    DEMO_REQUIREMENTS[0]?.id ?? '',
  );

  const categories = React.useMemo(
    () => Array.from(new Set(DEMO_REQUIREMENTS.map((r) => r.category))),
    [],
  );

  const filtered = React.useMemo(
    () =>
      DEMO_REQUIREMENTS.filter((req) => {
        const matchesStatus = statusFilter === 'all' || req.status === statusFilter;
        const matchesCat = categoryFilter === 'all' || req.category === categoryFilter;
        return matchesStatus && matchesCat;
      }),
    [statusFilter, categoryFilter],
  );

  const selected = filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null;

  return (
    <div className="space-y-6">
      <DemoBanner
        title="Requirements & Evidence Registry (Preview)"
        description="Notice how AI Confidence, Evidence Availability, Human Review, and Client Approval are tracked as four separate states."
      />

      <search className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="sm:w-52">
          <Select
            aria-label="Filter requirements by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | RequirementStatus)}
          >
            <option value="all">All statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="unclear">Unclear</option>
            <option value="missing">Missing Info</option>
            <option value="contradictory">Contradictory</option>
            <option value="pending">Pending Review</option>
          </Select>
        </div>
        <div className="sm:w-52">
          <Select
            aria-label="Filter requirements by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </Select>
        </div>
      </search>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-2">
          {filtered.map((req) => {
            const statusMeta = REQUIREMENT_STATUS_META[req.status];
            const isSelected = selected?.id === req.id;
            return (
              <button
                key={req.id}
                type="button"
                onClick={() => setSelectedId(req.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-charcoal bg-surface shadow-xs'
                    : 'border-beige bg-surface hover:border-olive/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-medium text-muted">
                    {req.code}
                  </span>
                  <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                </div>
                <p className="mt-2 font-medium text-charcoal">{req.title}</p>
                <p className="mt-1 text-xs text-muted">
                  {req.category} · {formatConfidencePercent(req.aiConfidence)}
                </p>
              </button>
            );
          })}
        </div>

        <Card className="lg:col-span-3">
          {selected ? (
            <>
              <CardHeader className="border-b border-beige">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs text-muted">{selected.code}</span>
                  <Badge tone={REQUIREMENT_STATUS_META[selected.status].tone}>
                    {REQUIREMENT_STATUS_META[selected.status].label}
                  </Badge>
                </div>
                <CardTitle className="mt-1 text-lg">{selected.title}</CardTitle>
                <CardDescription>{selected.description}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-5 pt-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-beige bg-canvas p-3">
                    <p className="text-xs text-muted">1. AI Extraction Confidence</p>
                    <p className="mt-1 text-sm font-medium text-charcoal">
                      {formatConfidencePercent(selected.aiConfidence)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-beige bg-canvas p-3">
                    <p className="text-xs text-muted">2. Evidence Availability</p>
                    <div className="mt-1">
                      <Badge
                        tone={
                          EVIDENCE_AVAILABILITY_META[selected.evidenceAvailability].tone
                        }
                      >
                        <FileSearch className="h-3 w-3" aria-hidden="true" />
                        {EVIDENCE_AVAILABILITY_META[selected.evidenceAvailability].label}
                      </Badge>
                    </div>
                  </div>
                  <div className="rounded-lg border border-beige bg-canvas p-3">
                    <p className="text-xs text-muted">3. Human Review Status</p>
                    <div className="mt-1">
                      <Badge tone={APPROVAL_STATUS_META[selected.humanReviewStatus].tone}>
                        <UserCheck className="h-3 w-3" aria-hidden="true" />
                        {APPROVAL_STATUS_META[selected.humanReviewStatus].label}
                      </Badge>
                    </div>
                  </div>
                  <div className="rounded-lg border border-beige bg-canvas p-3">
                    <p className="text-xs text-muted">4. Client Approval Status</p>
                    <div className="mt-1">
                      <Badge
                        tone={APPROVAL_STATUS_META[selected.clientApprovalStatus].tone}
                      >
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        {APPROVAL_STATUS_META[selected.clientApprovalStatus].label}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Evidence Preview (Sample Quotes)
                  </p>
                  {selected.evidence && selected.evidence.length > 0 ? (
                    selected.evidence.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-lg border border-beige bg-ivory/60 p-4"
                      >
                        <div className="flex items-start gap-2.5">
                          <Quote
                            className="mt-0.5 h-4 w-4 shrink-0 text-olive"
                            aria-hidden="true"
                          />
                          <div>
                            <p className="text-sm italic text-charcoal">{ev.quote}</p>
                            <p className="mt-1.5 text-xs text-muted">
                              {ev.speaker ?? 'Unknown speaker'} ·{' '}
                              {ev.timestampLabel ?? '00:00'} ·{' '}
                              {ev.sourceReference ?? 'Sample transcript'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-lg border border-dashed border-beige bg-canvas p-4 text-sm text-muted">
                      No verified transcript quote linked yet. Generate a client
                      clarification question in Phase 7.
                    </div>
                  )}
                </div>

                <p className="text-xs text-muted">
                  Last updated {formatDateShort(selected.updatedAt)} · Sample preview
                  record
                </p>
              </CardContent>
            </>
          ) : null}
        </Card>
      </div>
    </div>
  );
}
