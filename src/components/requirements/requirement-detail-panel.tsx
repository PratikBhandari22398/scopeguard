'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Check,
  Clock,
  Edit3,
  HelpCircle,
  Loader2,
  Quote,
  ShieldCheck,
  UserCheck,
  X,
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  APPROVAL_STATUS_META,
  EVIDENCE_AVAILABILITY_META,
  REQUIREMENT_CATEGORY_LABELS,
  REQUIREMENT_EXTRACTION_STATUS_META,
  REQUIREMENT_STATUS_META,
} from '@/lib/constants/statuses';
import { formatConfidencePercent, formatDateTimeShort } from '@/lib/utils/format';
import type { Requirement } from '@/types';
import type { RequirementCategorySlug } from '@/types/requirement';

interface RequirementDetailPanelProps {
  requirement: Requirement;
  canWrite: boolean;
  onUpdated: (updated: Requirement) => void;
}

export function RequirementDetailPanel({
  requirement,
  canWrite,
  onUpdated,
}: RequirementDetailPanelProps) {
  const [editing, setEditing] = React.useState(false);
  const [descriptionDraft, setDescriptionDraft] = React.useState(requirement.description);
  const [reviewNotesDraft, setReviewNotesDraft] = React.useState(
    requirement.reviewNotes ?? '',
  );
  const [busyAction, setBusyAction] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const statusMeta = REQUIREMENT_STATUS_META[requirement.status];
  const extractionMeta = requirement.extractionStatus
    ? REQUIREMENT_EXTRACTION_STATUS_META[requirement.extractionStatus]
    : null;
  const reviewMeta = APPROVAL_STATUS_META[requirement.humanReviewStatus];
  const clientMeta = APPROVAL_STATUS_META[requirement.clientApprovalStatus];
  const evidenceMeta = EVIDENCE_AVAILABILITY_META[requirement.evidenceAvailability];

  const categoryLabel =
    REQUIREMENT_CATEGORY_LABELS[requirement.category as RequirementCategorySlug] ??
    requirement.category;

  const isContradictory =
    requirement.status === 'contradictory' ||
    requirement.extractionStatus === 'contradictory';

  const handleSaveDescription = async () => {
    setError(null);
    setBusyAction('edit');
    try {
      const response = await fetch(`/api/requirements/${requirement.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: descriptionDraft,
          reviewNotes: reviewNotesDraft || null,
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload?.error?.message ?? 'Unable to save requirement edit.');
        return;
      }
      setEditing(false);
      onUpdated(payload.requirement);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Network error updating requirement.',
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleReviewAction = async (action: 'confirm' | 'reject' | 'mark_unclear') => {
    setError(null);
    setBusyAction(action);
    try {
      const response = await fetch(`/api/requirements/${requirement.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          reviewNotes: reviewNotesDraft || null,
          ...(editing && descriptionDraft.trim() !== requirement.description
            ? { editedDescription: descriptionDraft }
            : {}),
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload?.error?.message ?? 'Unable to record human review.');
        return;
      }
      setEditing(false);
      onUpdated(payload.requirement);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error recording review.');
    } finally {
      setBusyAction(null);
    }
  };

  const evidenceList = requirement.evidence ?? [];
  const reviews = requirement.reviews ?? [];

  return (
    <Card>
      <CardHeader className="border-b border-beige">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-semibold text-olive">
            {requirement.code}
          </span>
          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
          {extractionMeta ? (
            <Badge tone={extractionMeta.tone}>{extractionMeta.label}</Badge>
          ) : null}
          <Badge tone={evidenceMeta.tone}>{evidenceMeta.label}</Badge>
          <Badge tone="beige">{categoryLabel}</Badge>
        </div>

        <CardTitle className="mt-2 text-lg">{requirement.title}</CardTitle>
        <CardDescription className="text-xs">
          {formatConfidencePercent(requirement.aiConfidence)}
          {requirement.sourceMeetingId ? (
            <>
              {' · '}Source meeting:{' '}
              <Link
                href={`/projects/${requirement.projectId}/meetings/${requirement.sourceMeetingId}`}
                className="font-medium text-charcoal underline underline-offset-2"
              >
                {requirement.sourceMeetingTitle || 'Inspect transcript'}
              </Link>
            </>
          ) : null}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5 pt-5">
        {isContradictory ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-terracotta/50 bg-terracotta/10 p-3.5 text-xs text-charcoal"
          >
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-terracotta"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Contradictory Requirement Signals</p>
              <p className="mt-0.5">
                {requirement.contradictionSummary ||
                  'Conflicting statements exist across meeting evidence. Both statements are preserved below for human resolution.'}
              </p>
            </div>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-terracotta/50 bg-terracotta/10 px-3 py-2 text-xs text-charcoal"
          >
            {error}
          </div>
        ) : null}

        {/* Distinct Governance Separation */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-beige bg-ivory/60 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
              <UserCheck className="h-3.5 w-3.5 text-olive" aria-hidden="true" />
              Human Review Status
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge tone={reviewMeta.tone}>{reviewMeta.label}</Badge>
              {requirement.reviewedAt ? (
                <span className="text-[11px] text-muted">
                  by{' '}
                  {requirement.reviewedByName ||
                    requirement.reviewedByEmail ||
                    'Team member'}{' '}
                  on {formatDateTimeShort(requirement.reviewedAt)}
                </span>
              ) : null}
            </div>
          </div>

          <div className="rounded-xl border border-beige bg-ivory/60 p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
              <ShieldCheck className="h-3.5 w-3.5 text-olive" aria-hidden="true" />
              Stakeholder Scope Approval
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge tone={clientMeta.tone}>{clientMeta.label}</Badge>
              <span className="text-[11px] text-muted">
                Separate from AI extraction and internal review
              </span>
            </div>
          </div>
        </div>

        {/* Description + Immutable AI Original Snapshot */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">
              Requirement Description
            </p>
            {canWrite && !editing ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setDescriptionDraft(requirement.description);
                  setEditing(true);
                }}
              >
                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Description
              </Button>
            ) : null}
          </div>

          {editing ? (
            <div className="space-y-2">
              <Textarea
                rows={4}
                value={descriptionDraft}
                onChange={(e) => setDescriptionDraft(e.target.value)}
                aria-label="Edit requirement description"
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditing(false);
                    setDescriptionDraft(requirement.description);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={busyAction === 'edit'}
                  onClick={() => void handleSaveDescription()}
                >
                  {busyAction === 'edit' ? 'Saving...' : 'Save Edit'}
                </Button>
              </div>
            </div>
          ) : (
            <p className="whitespace-pre-line rounded-xl border border-beige bg-canvas p-3.5 text-sm leading-relaxed text-graphite">
              {requirement.description}
            </p>
          )}

          {requirement.originalAiDescription &&
          requirement.originalAiDescription !== requirement.description ? (
            <div className="rounded-xl border border-dashed border-beige bg-ivory/40 p-3 text-xs">
              <p className="font-semibold text-muted">
                Original AI Extraction (Preserved Immutable Record)
              </p>
              <p className="mt-1 whitespace-pre-line text-graphite">
                {requirement.originalAiDescription}
              </p>
            </div>
          ) : null}
        </div>

        {/* Verbatim Evidence */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Verbatim Transcript Evidence ({evidenceList.length})
          </p>

          {evidenceList.length === 0 ? (
            <div className="rounded-xl border border-terracotta/40 bg-terracotta/5 p-3.5 text-xs text-graphite">
              No verbatim supporting quotation could be verified in the source transcript.
              Review manually before confirming.
            </div>
          ) : (
            <div className="space-y-2.5">
              {evidenceList.map((ev) => (
                <div
                  key={ev.id}
                  className={`rounded-xl border p-3.5 text-xs ${
                    ev.evidenceRole === 'conflicting'
                      ? 'border-terracotta/50 bg-terracotta/5'
                      : 'border-beige bg-ivory/60'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <Quote
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-olive"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <blockquote className="italic text-charcoal">
                        &ldquo;{ev.quote}&rdquo;
                      </blockquote>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
                        <span>{ev.speaker || 'Speaker unattributed'}</span>
                        <span>•</span>
                        <span>{ev.timestampLabel || 'No timestamp'}</span>
                        {ev.evidenceRole === 'conflicting' ? (
                          <Badge tone="terracotta">Conflicting Statement</Badge>
                        ) : null}
                        {ev.verificationStatus === 'verified_exact' ? (
                          <Badge tone="sage">Exact Verbatim</Badge>
                        ) : ev.verificationStatus === 'verified_normalized' ? (
                          <Badge tone="olive">Normalized Verbatim</Badge>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Human Review Controls */}
        {canWrite ? (
          <div className="space-y-3 rounded-xl border border-beige bg-ivory/50 p-4">
            <Label htmlFor={`review-notes-${requirement.id}`}>Human Review Notes</Label>
            <Textarea
              id={`review-notes-${requirement.id}`}
              rows={2}
              value={reviewNotesDraft}
              onChange={(e) => setReviewNotesDraft(e.target.value)}
              placeholder="Document verification rationale, clarifications needed, or rejection reason..."
            />

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                disabled={busyAction !== null}
                onClick={() => void handleReviewAction('confirm')}
              >
                {busyAction === 'confirm' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Confirm
              </Button>

              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busyAction !== null}
                onClick={() => void handleReviewAction('mark_unclear')}
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Mark Unclear
              </Button>

              <Button
                type="button"
                size="sm"
                variant="terracotta"
                disabled={busyAction !== null}
                onClick={() => void handleReviewAction('reject')}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Reject
              </Button>
            </div>
          </div>
        ) : requirement.reviewNotes ? (
          <div className="rounded-xl border border-beige bg-ivory/40 p-3 text-xs">
            <p className="font-semibold text-muted">Reviewer Notes</p>
            <p className="mt-1 text-graphite">{requirement.reviewNotes}</p>
          </div>
        ) : null}

        {/* Immutable Audit Trail */}
        <div className="space-y-2 border-t border-beige pt-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            Review Audit History ({reviews.length})
          </p>
          {reviews.length === 0 ? (
            <p className="text-xs text-muted">No human review actions recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-lg border border-beige bg-canvas px-3 py-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-charcoal">
                      {rev.action.replace(/_/g, ' ')}
                    </span>
                    <span className="text-muted">
                      {rev.reviewerName || rev.reviewerEmail || 'Reviewer'} ·{' '}
                      {formatDateTimeShort(rev.createdAt)}
                    </span>
                  </div>
                  {rev.reviewNotes ? (
                    <p className="mt-1 text-graphite">{rev.reviewNotes}</p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
