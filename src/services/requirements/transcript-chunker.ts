import type { TranscriptSegment } from '@/types';

export interface TranscriptChunk {
  index: number;
  text: string;
  segmentIds: string[];
}

function formatSegmentLine(segment: TranscriptSegment): string {
  const metaParts: string[] = [segment.id];
  if (segment.timestampStart) {
    metaParts.push(
      segment.timestampEnd
        ? `${segment.timestampStart}-${segment.timestampEnd}`
        : segment.timestampStart,
    );
  }
  if (segment.speaker) {
    metaParts.push(segment.speaker);
  }
  return `[${metaParts.join(' | ')}]: ${segment.text}`;
}

export function chunkTranscriptForExtraction(params: {
  transcriptText: string;
  parsedSegments?: TranscriptSegment[];
  maxChunkChars?: number;
}): TranscriptChunk[] {
  const maxChars = Math.max(500, params.maxChunkChars ?? 12_000);
  const raw = params.transcriptText.trim();
  if (!raw) return [];

  const segments =
    params.parsedSegments && params.parsedSegments.length > 0
      ? params.parsedSegments
      : raw
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean)
          .map<TranscriptSegment>((text, idx) => ({
            id: `para-${idx + 1}`,
            index: idx + 1,
            speaker: null,
            timestampStart: null,
            timestampEnd: null,
            text,
          }));

  const chunks: TranscriptChunk[] = [];
  let currentLines: string[] = [];
  let currentSegmentIds: string[] = [];
  let currentLen = 0;

  const flush = () => {
    if (currentLines.length === 0) return;
    chunks.push({
      index: chunks.length,
      text: currentLines.join('\n\n'),
      segmentIds: currentSegmentIds,
    });
    currentLines = [];
    currentSegmentIds = [];
    currentLen = 0;
  };

  for (const segment of segments) {
    const formatted = formatSegmentLine(segment);

    if (formatted.length > maxChars) {
      flush();
      // Split oversized single block cleanly along line/word boundaries
      const words = segment.text.split(/(\s+)/);
      let buffer = '';
      for (const token of words) {
        if (buffer.length + token.length > maxChars - 120 && buffer.trim()) {
          chunks.push({
            index: chunks.length,
            text: formatSegmentLine({ ...segment, text: buffer.trim() }),
            segmentIds: [segment.id],
          });
          buffer = '';
        }
        buffer += token;
      }
      if (buffer.trim()) {
        chunks.push({
          index: chunks.length,
          text: formatSegmentLine({ ...segment, text: buffer.trim() }),
          segmentIds: [segment.id],
        });
      }
      continue;
    }

    const projectedLen =
      currentLen + (currentLines.length > 0 ? 2 : 0) + formatted.length;
    if (projectedLen > maxChars && currentLines.length > 0) {
      flush();
    }

    currentLines.push(formatted);
    currentSegmentIds.push(segment.id);
    currentLen += (currentLines.length > 1 ? 2 : 0) + formatted.length;
  }

  flush();
  return chunks;
}
