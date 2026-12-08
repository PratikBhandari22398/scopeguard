'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatDateTimeShort } from '@/lib/utils/format';
import type { AiExtractionRun } from '@/types';

interface MeetingAnalysisPanelProps {
  meetingId: string;
  projectId: string;
  transcriptReady: boolean;
  transcriptLength: number;
  canWrite: boolean;
  initialRuns?: AiExtractionRun[];
}

export function MeetingAnalysisPanel({
  meetingId,
  projectId,
  transcriptReady,
  transcriptLength,
  canWrite,
  initialRuns = [],
}: MeetingAnalysisPanelProps) {
  const [runs, setRuns] = React.useState<AiExtractionRun[]>(initialRuns);
  const [loadingRuns, setLoadingRuns] = React.useState(initialRuns.length === 0);
  const [analyzing, setAnalyzing] = React.useState(false);
  const [extractingKind, setExtractingKind] = React.useState<
    'decisions' | 'action-items' | null
  >(null);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [extractedSummary, setExtractedSummary] = React.useState<{
    count: number;
    reused: boolean;
    warnings: string[];
  } | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    fetch(`/api/meetings/${meetingId}/analyze`, { cache: 'no-store' })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok && Array.isArray(data.runs)) {
          setRuns(data.runs);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoadingRuns(false);
      });

    return () => {
      cancelled = true;
    };
  }, [meetingId]);

  const latestRun = runs[0] ?? null;
  const canRun =
    canWrite &&
    transcriptReady &&
    transcriptLength >= 30 &&
    !analyzing &&
    extractingKind === null;

  const runSecondaryExtraction = async (kind: 'decisions' | 'action-items') => {
    setError(null);
    setNotice(null);
    setExtractingKind(kind);
    try {
      const endpoint =
        kind === 'decisions'
          ? `/api/projects/${projectId}/decisions/extract`
          : `/api/meetings/${meetingId}/extract-action-items`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body:
          kind === 'decisions'
            ? JSON.stringify({ meetingId, includeRequirements: false })
            : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error?.message ?? `Failed to extract ${kind}.`);
        return;
      }
      const createdCount = Array.isArray(data.created) ? data.created.length : 0;
      const skipped =
        typeof data.skippedDuplicates === 'number' ? data.skippedDuplicates : 0;
      setNotice(
        `Extracted ${createdCount} new ${kind === 'decisions' ? 'decision(s)' : 'action item(s)'} via ${data.model ?? 'Gemini'} (${skipped} duplicate(s) skipped).`,
      );
    } finally {
      setExtractingKind(null);
    }
  };

  const runAnalysis = async (forceRerun = false) => {
    setError(null);
    setNotice(null);
    setAnalyzing(true);
    try {
      const response = await fetch(`/api/meetings/${meetingId}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ forceRerun }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload?.error?.message ?? 'Requirement extraction did not complete.');
        // Refresh run history so failed run status shows accurately
        const refreshRes = await fetch(`/api/meetings/${meetingId}/analyze`, {
          cache: 'no-store',
        }).catch(() => null);
        if (refreshRes?.ok) {
          const refreshJson = await refreshRes.json().catch(() => ({}));
          if (Array.isArray(refreshJson.runs)) setRuns(refreshJson.runs);
        }
        return;
      }

      if (payload.run) {
        setRuns((prev) => [
          payload.run as AiExtractionRun,
          ...prev.filter((r) => r.id !== payload.run.id),
        ]);
      }

      const count = Array.isArray(payload.requirements) ? payload.requirements.length : 0;
      const reused = Boolean(payload.reused);
      const warnings = Array.isArray(payload.warnings) ? payload.warnings : [];
      setExtractedSummary({ count, reused, warnings });
      setNotice(
        reused
          ? `Matched existing extraction run (${count} requirement${count === 1 ? '' : 's'} already consolidated).`
          : `Gemini extracted and verified ${count} requirement${count === 1 ? '' : 's'} with verbatim evidence.`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Network error during Gemini requirement extraction.',
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <Card>
      <CardHeader className="border-b-2 border-charcoal bg-lavender/25">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-deep-purple" aria-hidden="true" />
              AI Requirement &amp; Evidence Extraction (Gemini)
            </CardTitle>
            <CardDescription>
              Analyze the completed meeting transcript on the server to extract structured
              requirements anchored to verbatim quotes, speakers, and timestamps.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {latestRun?.status === 'failed' && canRun ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!canRun}
                onClick={() => void runAnalysis(true)}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry Extraction
              </Button>
            ) : null}

            {latestRun?.status === 'completed' && canRun ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!canRun}
                onClick={() => void runAnalysis(true)}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Re-run Extraction
              </Button>
            ) : null}

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canRun}
              onClick={() => void runSecondaryExtraction('decisions')}
            >
              {extractingKind === 'decisions'
                ? 'Extracting Decisions...'
                : 'Extract Decisions'}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!canRun}
              onClick={() => void runSecondaryExtraction('action-items')}
            >
              {extractingKind === 'action-items'
                ? 'Extracting Actions...'
                : 'Extract Action Items'}
            </Button>

            <Button
              type="button"
              disabled={!canRun}
              onClick={() => void runAnalysis(false)}
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Analyzing Transcript...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Analyze Transcript
                </>
              )}
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-4">
        {analyzing || extractingKind ? (
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl border-2 border-charcoal bg-lavender/45 px-4 py-3 text-xs font-semibold text-charcoal shadow-editorial-sm"
          >
            <Loader2
              className="h-4 w-4 shrink-0 animate-spin text-deep-purple"
              aria-hidden="true"
            />
            <span>
              {analyzing
                ? 'Analyzing transcript · Extracting requirements, finding verbatim evidence, and checking contradictions...'
                : extractingKind === 'decisions'
                  ? 'Extracting grounded project decisions and speaker evidence...'
                  : 'Extracting follow-up action items, owners, and due dates...'}
            </span>
          </div>
        ) : null}
        {!transcriptReady || transcriptLength < 30 ? (
          <p className="rounded-lg border border-beige bg-ivory/60 px-3 py-2 text-xs text-muted">
            {!canWrite
              ? 'Read-only access: project editors or leads can run transcript analysis.'
              : 'Complete transcript ingestion above (at least 30 characters) before running AI requirement extraction.'}
          </p>
        ) : null}

        {analyzing ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2.5 rounded-xl border border-olive/40 bg-ivory px-4 py-3 text-xs text-charcoal"
          >
            <Loader2 className="h-4 w-4 animate-spin text-olive" aria-hidden="true" />
            <span>
              Running structured Gemini extraction, verbatim quote verification, and
              deduplication...
            </span>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-xl border border-terracotta/50 bg-terracotta/10 px-4 py-3 text-xs text-charcoal sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-terracotta"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
            {canRun ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void runAnalysis(true)}
              >
                Retry
              </Button>
            ) : null}
          </div>
        ) : null}

        {notice ? (
          <div className="flex flex-col gap-2 rounded-xl border border-olive/40 bg-sage/45 px-4 py-3 text-xs text-charcoal sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-olive" aria-hidden="true" />
              <span>{notice}</span>
            </div>
            <Link
              href={`/projects/${projectId}?tab=requirements`}
              className={buttonVariants({ size: 'sm', variant: 'outline' })}
            >
              Review Requirements
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        {extractedSummary && extractedSummary.warnings.length > 0 ? (
          <div className="rounded-lg border border-beige bg-ivory/60 px-3 py-2 text-xs text-muted">
            {extractedSummary.warnings.map((w) => (
              <p key={w}>• {w}</p>
            ))}
          </div>
        ) : null}

        {loadingRuns ? (
          <p className="text-xs text-muted">Checking prior extraction runs...</p>
        ) : latestRun ? (
          <div className="flex flex-col gap-2 rounded-xl border border-beige bg-canvas p-3.5 text-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-charcoal">Latest Run</span>
                <Badge
                  tone={
                    latestRun.status === 'completed'
                      ? 'sage'
                      : latestRun.status === 'failed'
                        ? 'terracotta'
                        : 'olive'
                  }
                >
                  {latestRun.status}
                </Badge>
                <Badge tone="beige">{latestRun.model}</Badge>
              </div>
              <p className="text-muted">
                {latestRun.deduplicatedCount} unique item(s) persisted from{' '}
                {latestRun.chunkCount} chunk(s) ·{' '}
                {formatDateTimeShort(latestRun.completedAt ?? latestRun.startedAt)}
                {latestRun.usageMetadata.totalTokens
                  ? ` · ${latestRun.usageMetadata.totalTokens} tokens`
                  : ''}
              </p>
              {latestRun.errorMessage ? (
                <p className="text-terracotta">{latestRun.errorMessage}</p>
              ) : null}
            </div>

            <Link
              href={`/projects/${projectId}?tab=requirements`}
              className={buttonVariants({ size: 'sm', variant: 'outline' })}
            >
              Open Requirements Tab
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
