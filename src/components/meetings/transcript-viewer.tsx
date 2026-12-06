'use client';

import * as React from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  Search,
  User,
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
import { MEETING_STATUS_META } from '@/lib/constants/statuses';
import { formatDateTimeShort, formatFileSize } from '@/lib/utils/format';
import type { MeetingSource, TranscriptMetadata, TranscriptSegment } from '@/types';

interface TranscriptViewerProps {
  meetingId: string;
  transcriptText: string | null;
  parsedSegments: TranscriptSegment[];
  transcriptMetadata: TranscriptMetadata | null;
  sources: MeetingSource[];
}

function renderHighlightedText(text: string, query: string): React.ReactNode {
  const needle = query.trim();
  if (!needle) return text;

  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) =>
    part.toLowerCase() === needle.toLowerCase() ? (
      <mark
        key={`${idx}-${part}`}
        className="rounded bg-sage px-1 py-0.5 font-medium text-charcoal"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={`${idx}-${part.slice(0, 8)}`}>{part}</React.Fragment>
    ),
  );
}

export function TranscriptViewer({
  meetingId,
  transcriptText,
  parsedSegments,
  transcriptMetadata,
  sources,
}: TranscriptViewerProps) {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [viewMode, setViewMode] = React.useState<'formatted' | 'raw'>('formatted');
  const [copied, setCopied] = React.useState(false);
  const [activeMatchIndex, setActiveMatchIndex] = React.useState(0);
  const [downloadingId, setDownloadingId] = React.useState<string | null>(null);
  const [downloadError, setDownloadError] = React.useState<string | null>(null);

  const segmentRefs = React.useRef<Record<string, HTMLDivElement | null>>({});

  const matchingSegmentIds = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return parsedSegments
      .filter(
        (seg) =>
          seg.text.toLowerCase().includes(q) ||
          (seg.speaker?.toLowerCase().includes(q) ?? false),
      )
      .map((seg) => seg.id);
  }, [parsedSegments, searchQuery]);

  const jumpToMatch = (direction: 1 | -1) => {
    if (matchingSegmentIds.length === 0) return;
    const nextIdx =
      (activeMatchIndex + direction + matchingSegmentIds.length) %
      matchingSegmentIds.length;
    setActiveMatchIndex(nextIdx);
    const targetId = matchingSegmentIds[nextIdx];
    if (!targetId) return;
    const el = segmentRefs.current[targetId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleCopy = async () => {
    if (!transcriptText) return;
    await navigator.clipboard.writeText(transcriptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadSource = async (source: MeetingSource) => {
    setDownloadError(null);
    setDownloadingId(source.id);
    try {
      const response = await fetch(
        `/api/meetings/${meetingId}/sources?sourceId=${encodeURIComponent(source.id)}`,
      );
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.signedUrl) {
        setDownloadError(
          payload?.error?.message ?? 'Unable to generate authorized download link.',
        );
        return;
      }

      const anchor = document.createElement('a');
      anchor.href = payload.signedUrl;
      anchor.download = source.originalFilename ?? 'meeting-source';
      anchor.rel = 'noopener noreferrer';
      anchor.target = '_blank';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Unable to download source file.',
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="border-b border-beige">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Transcript Viewer</CardTitle>
              <CardDescription>
                {transcriptText
                  ? `${transcriptMetadata?.wordCount ?? transcriptText.split(/\s+/).length} words · ${transcriptMetadata?.segmentCount ?? parsedSegments.length} segments${transcriptMetadata?.speakers?.length ? ` · ${transcriptMetadata.speakers.length} speakers` : ''}`
                  : 'No normalized transcript available for this meeting yet.'}
              </CardDescription>
            </div>

            {transcriptText ? (
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-lg border border-beige bg-ivory p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('formatted')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      viewMode === 'formatted'
                        ? 'bg-surface text-charcoal shadow-xs'
                        : 'text-muted hover:text-charcoal'
                    }`}
                  >
                    Formatted
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('raw')}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      viewMode === 'raw'
                        ? 'bg-surface text-charcoal shadow-xs'
                        : 'text-muted hover:text-charcoal'
                    }`}
                  >
                    Plain Text
                  </button>
                </div>

                <Button type="button" size="sm" variant="outline" onClick={handleCopy}>
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-olive" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy Transcript
                    </>
                  )}
                </Button>
              </div>
            ) : null}
          </div>

          {transcriptText ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <div className="relative min-w-[220px] flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <Input
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setActiveMatchIndex(0);
                  }}
                  placeholder="Search transcript by keyword or speaker..."
                  aria-label="Search inside transcript"
                  className="pl-9"
                />
              </div>
              {searchQuery.trim() ? (
                <div className="flex items-center gap-1.5 text-xs text-muted">
                  <span>
                    {matchingSegmentIds.length}{' '}
                    {matchingSegmentIds.length === 1
                      ? 'segment match'
                      : 'segment matches'}
                  </span>
                  {viewMode === 'formatted' && matchingSegmentIds.length > 0 ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => jumpToMatch(-1)}
                        aria-label="Previous match"
                      >
                        <ChevronUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => jumpToMatch(1)}
                        aria-label="Next match"
                      >
                        <ChevronDown className="h-3.5 w-3.5" />
                      </Button>
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="pt-5">
          {!transcriptText ? (
            <div className="rounded-xl border border-dashed border-beige bg-ivory/40 px-6 py-10 text-center text-sm text-muted">
              Paste a transcript or upload a `.txt`, `.vtt`, `.srt`, `.pdf`, or `.docx`
              file above to extract and view formatted meeting notes.
            </div>
          ) : viewMode === 'raw' || parsedSegments.length === 0 ? (
            <pre className="max-h-[540px] overflow-y-auto whitespace-pre-wrap rounded-xl border border-beige bg-canvas p-4 font-mono text-xs leading-relaxed text-graphite">
              {renderHighlightedText(transcriptText, searchQuery)}
            </pre>
          ) : (
            <div className="max-h-[560px] space-y-3 overflow-y-auto pr-1">
              {parsedSegments.map((segment) => {
                const isActiveMatch = matchingSegmentIds[activeMatchIndex] === segment.id;
                const isMatched = matchingSegmentIds.includes(segment.id);
                return (
                  <div
                    key={segment.id}
                    ref={(el) => {
                      segmentRefs.current[segment.id] = el;
                    }}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      isActiveMatch
                        ? 'border-charcoal bg-sage/35'
                        : isMatched
                          ? 'border-olive/50 bg-ivory/80'
                          : 'border-beige bg-surface'
                    }`}
                  >
                    {(segment.speaker || segment.timestampStart) && (
                      <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
                        {segment.speaker ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-ivory px-2 py-0.5 font-medium text-charcoal">
                            <User className="h-3 w-3 text-olive" aria-hidden="true" />
                            {renderHighlightedText(segment.speaker, searchQuery)}
                          </span>
                        ) : null}
                        {segment.timestampStart ? (
                          <span className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-muted">
                            {segment.timestampStart}
                            {segment.timestampEnd ? ` → ${segment.timestampEnd}` : ''}
                          </span>
                        ) : null}
                      </div>
                    )}
                    <p className="whitespace-pre-line text-sm leading-relaxed text-graphite">
                      {renderHighlightedText(segment.text, searchQuery)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-beige">
          <CardTitle>Source Files &amp; Ingestion Metadata</CardTitle>
          <CardDescription>
            Original uploaded files are stored separately in private tenant-scoped
            storage. Signed download links expire automatically after 120 seconds.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-4">
          {downloadError ? (
            <div
              role="alert"
              className="rounded-lg border border-terracotta/40 bg-terracotta/10 px-3 py-2 text-xs text-charcoal"
            >
              {downloadError}
            </div>
          ) : null}

          {sources.length === 0 ? (
            <p className="text-xs text-muted">
              No uploaded files or recorded ingestion sources yet.
            </p>
          ) : (
            <div className="divide-y divide-beige rounded-xl border border-beige">
              {sources.map((source) => {
                const statusMeta =
                  MEETING_STATUS_META[source.processingStatus] ??
                  MEETING_STATUS_META.pending;
                return (
                  <div
                    key={source.id}
                    className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <FileText
                          className="h-4 w-4 shrink-0 text-olive"
                          aria-hidden="true"
                        />
                        <span className="truncate text-sm font-medium text-charcoal">
                          {source.originalFilename || source.label}
                        </span>
                        <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                      </div>
                      <p className="text-xs text-muted">
                        {source.mimeType || 'text/plain'}
                        {source.fileSizeBytes
                          ? ` · ${formatFileSize(source.fileSizeBytes)}`
                          : ''}
                        {' · '}Added {formatDateTimeShort(source.createdAt)}
                      </p>
                      {source.processingError ? (
                        <p className="text-xs text-terracotta">
                          {source.processingError}
                        </p>
                      ) : null}
                    </div>

                    {source.storagePath ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={downloadingId === source.id}
                        onClick={() => handleDownloadSource(source)}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        {downloadingId === source.id
                          ? 'Preparing...'
                          : 'Download Original'}
                      </Button>
                    ) : (
                      <Badge tone="beige">Pasted Text Source</Badge>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
