'use client';

import * as React from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { DemoBanner } from '@/components/shared/demo-banner';
import {
  APPROVAL_STATUS_META,
  SCOPE_CHANGE_CLASSIFICATION_META,
} from '@/lib/constants/statuses';
import { DEMO_SCOPE_CHANGES, DEMO_SCOPE_VERSIONS } from '@/lib/data/demo-data';
import { formatConfidencePercent, formatDateShort } from '@/lib/utils/format';
import type { ScopeChangeClassification } from '@/types';

export function ScopeChangesView() {
  const [classificationFilter, setClassificationFilter] = React.useState<
    'all' | ScopeChangeClassification
  >('all');

  const filtered = React.useMemo(
    () =>
      DEMO_SCOPE_CHANGES.filter(
        (item) =>
          classificationFilter === 'all' || item.classification === classificationFilter,
      ),
    [classificationFilter],
  );

  const activeBaseline = DEMO_SCOPE_VERSIONS[0];

  return (
    <div className="space-y-6">
      <DemoBanner
        title="Scope Change Intelligence (Preview)"
        description="Approved scope versions remain immutable. New meeting requests are compared against the locked baseline before client approval."
      />

      <div className="flex flex-col gap-3 rounded-xl border border-beige bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-beige bg-sage/60 text-charcoal">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-medium text-charcoal">
              Active Baseline: {activeBaseline?.label ?? 'None'}
            </p>
            <p className="text-xs text-muted">
              Immutable snapshot locked {formatDateShort(activeBaseline?.lockedAt)}
            </p>
          </div>
        </div>

        <div className="sm:w-56">
          <Select
            aria-label="Filter scope changes by classification"
            value={classificationFilter}
            onChange={(e) =>
              setClassificationFilter(e.target.value as 'all' | ScopeChangeClassification)
            }
          >
            <option value="all">All classifications</option>
            <option value="added">Added Scope</option>
            <option value="modified">Modified</option>
            <option value="removed">Removed</option>
            <option value="clarification">Clarification</option>
            <option value="contradiction">Contradiction</option>
            <option value="pending">Pending</option>
          </Select>
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((change) => {
          const classMeta = SCOPE_CHANGE_CLASSIFICATION_META[change.classification];
          const reviewMeta = APPROVAL_STATUS_META[change.reviewStatus];

          return (
            <Card key={change.id}>
              <CardHeader className="border-b border-beige">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={classMeta.tone}>{classMeta.label}</Badge>
                    <Badge tone={reviewMeta.tone}>Review: {reviewMeta.label}</Badge>
                  </div>
                  <span className="text-xs text-muted">
                    {formatConfidencePercent(change.aiConfidence)} ·{' '}
                    {change.sourceMeetingTitle ?? 'Sample source'}
                  </span>
                </div>
                <CardTitle className="mt-2">{change.title}</CardTitle>
              </CardHeader>

              <CardContent className="space-y-4 pt-4">
                <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
                  <div className="rounded-lg border border-beige bg-canvas p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Original Baseline Scope
                    </p>
                    <p className="mt-1.5 text-sm text-graphite">
                      {change.originalScopeText ?? 'Not present in approved baseline.'}
                    </p>
                  </div>

                  <div className="hidden items-center justify-center md:flex">
                    <ArrowRight className="h-4 w-4 text-muted" aria-hidden="true" />
                  </div>

                  <div className="rounded-lg border border-terracotta/40 bg-ivory/70 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                      New Incoming Request
                    </p>
                    <p className="mt-1.5 text-sm text-charcoal">
                      {change.proposedScopeText}
                    </p>
                  </div>
                </div>

                {change.impactSummary ? (
                  <p className="rounded-lg border border-beige bg-surface px-3.5 py-2.5 text-xs text-graphite">
                    <span className="font-semibold text-charcoal">Impact Note: </span>
                    {change.impactSummary}
                  </p>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
