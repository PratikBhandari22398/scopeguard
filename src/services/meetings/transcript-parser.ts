import { sanitizePlainText } from '@/lib/security/sanitize';
import type { TranscriptMetadata, TranscriptSegment } from '@/types';

export type TranscriptInputFormat =
  'txt' | 'vtt' | 'srt' | 'pdf' | 'docx' | 'md' | 'json' | 'pasted';

export interface ParseTranscriptOptions {
  format?: TranscriptInputFormat;
  originalFilename?: string | null;
  mimeType?: string | null;
  fileSizeBytes?: number | null;
  extractedBy?: string;
}

export interface ParsedTranscriptResult {
  normalizedText: string;
  segments: TranscriptSegment[];
  metadata: TranscriptMetadata;
}

export class TranscriptParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TranscriptParseError';
  }
}

const VTT_TIMING_RE =
  /^((?:\d{1,2}:)?\d{2}:\d{2}\.\d{3})\s*-->\s*((?:\d{1,2}:)?\d{2}:\d{2}\.\d{3})(?:\s+.*)?$/;

const SRT_TIMING_RE =
  /^(\d{1,2}:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{3})(?:\s+.*)?$/;

function stripBomAndNormalizeNewlines(raw: string): string {
  return raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

function stripSubtitleMarkup(text: string): string {
  return text
    .replace(/<\/?(?:i|b|u|c|lang|font|ruby|rt)[^>]*>/gi, '')
    .replace(/<v\s+([^>]+)>/gi, '')
    .replace(/<\/v>/gi, '')
    .trim();
}

function normalizeTimestamp(raw: string): string {
  const cleaned = raw.trim().replace(',', '.');
  const parts = cleaned.split(':');
  if (parts.length === 2) {
    return `00:${parts[0]}:${parts[1]}`;
  }
  return cleaned;
}

function extractSpeakerPrefix(line: string): {
  speaker: string | null;
  timestampStart: string | null;
  text: string;
} {
  // Pattern 1: [00:04:12] Speaker Name: utterance
  const bracketedTimeMatch = line.match(
    /^\[(\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?)\]\s+([^:\n]{1,60}):\s*(.+)$/,
  );
  if (bracketedTimeMatch?.[1] && bracketedTimeMatch[2] && bracketedTimeMatch[3]) {
    return {
      timestampStart: normalizeTimestamp(bracketedTimeMatch[1]),
      speaker: bracketedTimeMatch[2].trim(),
      text: bracketedTimeMatch[3].trim(),
    };
  }

  // Pattern 2: [00:04:12] utterance (timestamp only)
  const timestampOnlyMatch = line.match(
    /^\[(\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?)\]\s+(.+)$/,
  );
  if (timestampOnlyMatch?.[1] && timestampOnlyMatch[2]) {
    return {
      timestampStart: normalizeTimestamp(timestampOnlyMatch[1]),
      speaker: null,
      text: timestampOnlyMatch[2].trim(),
    };
  }

  // Pattern 3: 00:04:12 - Speaker Name: utterance
  const dashTimeMatch = line.match(
    /^(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–]\s*([^:\n]{1,60}):\s*(.+)$/,
  );
  if (dashTimeMatch?.[1] && dashTimeMatch[2] && dashTimeMatch[3]) {
    return {
      timestampStart: normalizeTimestamp(dashTimeMatch[1]),
      speaker: dashTimeMatch[2].trim(),
      text: dashTimeMatch[3].trim(),
    };
  }

  // Pattern 4: Speaker Name (00:04:12): utterance
  const speakerWithTimeMatch = line.match(
    /^([A-Za-z0-9_ .'-]{1,50})\s*\((\d{1,2}:\d{2}(?::\d{2})?)\)\s*:\s*(.+)$/,
  );
  if (speakerWithTimeMatch?.[1] && speakerWithTimeMatch[2] && speakerWithTimeMatch[3]) {
    return {
      speaker: speakerWithTimeMatch[1].trim(),
      timestampStart: normalizeTimestamp(speakerWithTimeMatch[2]),
      text: speakerWithTimeMatch[3].trim(),
    };
  }

  // Pattern 5: Speaker Name: utterance (exclude URLs/bullet points/timestamps)
  const speakerOnlyMatch = line.match(/^([A-Za-z][A-Za-z0-9_ .'()-]{0,55}):\s+(.+)$/);
  if (
    speakerOnlyMatch?.[1] &&
    speakerOnlyMatch[2] &&
    !/^(?:http|https|mailto|note|warning|action|todo)$/i.test(speakerOnlyMatch[1].trim())
  ) {
    return {
      speaker: speakerOnlyMatch[1].trim(),
      timestampStart: null,
      text: speakerOnlyMatch[2].trim(),
    };
  }

  return { speaker: null, timestampStart: null, text: line };
}

function buildNormalizedText(segments: TranscriptSegment[]): string {
  const formattedBlocks = segments.map((segment) => {
    const timeLabel = segment.timestampStart
      ? segment.timestampEnd
        ? `[${segment.timestampStart} - ${segment.timestampEnd}]`
        : `[${segment.timestampStart}]`
      : '';
    const speakerLabel = segment.speaker ? `${segment.speaker}:` : '';
    const prefix = [timeLabel, speakerLabel].filter(Boolean).join(' ');
    return prefix ? `${prefix} ${segment.text}` : segment.text;
  });

  return formattedBlocks.join('\n\n').trim();
}

export class TranscriptParser {
  parse(rawText: string, options: ParseTranscriptOptions = {}): ParsedTranscriptResult {
    const format = options.format ?? 'pasted';
    const cleaned = sanitizePlainText(stripBomAndNormalizeNewlines(rawText), 250_000);

    if (!cleaned) {
      throw new TranscriptParseError('Transcript content is empty after normalization.');
    }

    let segments: TranscriptSegment[];

    if (format === 'vtt') {
      segments = this.parseVtt(cleaned);
    } else if (format === 'srt') {
      segments = this.parseSrt(cleaned);
    } else {
      segments = this.parsePlainOrDocumentText(cleaned);
    }

    if (segments.length === 0) {
      throw new TranscriptParseError(
        `No readable transcript content could be parsed (${format.toUpperCase()}).`,
      );
    }

    const normalizedText = sanitizePlainText(buildNormalizedText(segments), 250_000);
    const speakers = Array.from(
      new Set(
        segments.map((s) => s.speaker).filter((s): s is string => Boolean(s && s.trim())),
      ),
    );
    const wordCount = normalizedText
      ? normalizedText.split(/\s+/).filter(Boolean).length
      : 0;
    const lineCount = normalizedText ? normalizedText.split('\n').length : 0;

    return {
      normalizedText,
      segments,
      metadata: {
        format,
        wordCount,
        lineCount,
        segmentCount: segments.length,
        speakers,
        hasTimestamps: segments.some((s) => Boolean(s.timestampStart)),
        hasSpeakers: speakers.length > 0,
        originalFilename: options.originalFilename ?? null,
        mimeType: options.mimeType ?? null,
        fileSizeBytes: options.fileSizeBytes ?? null,
        extractedBy: options.extractedBy ?? 'transcript-parser',
      },
    };
  }

  private parseVtt(content: string): TranscriptSegment[] {
    const blocks = content.split(/\n{2,}/);
    const segments: TranscriptSegment[] = [];

    for (const rawBlock of blocks) {
      const lines = rawBlock
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      if (lines.length === 0) continue;

      const firstBlockLine = lines[0] ?? '';

      // Skip WEBVTT file header, NOTE comments, STYLE, and REGION headers
      if (
        /^WEBVTT(?:\s|$)/i.test(firstBlockLine) ||
        /^NOTE(?:\s|$)/i.test(firstBlockLine) ||
        /^STYLE(?:\s|$)/i.test(firstBlockLine) ||
        /^REGION(?:\s|$)/i.test(firstBlockLine)
      ) {
        continue;
      }

      let timingIdx = -1;
      let timingMatch: RegExpMatchArray | null = null;
      for (let i = 0; i < Math.min(lines.length, 2); i += 1) {
        const candidateLine = lines[i] ?? '';
        const match = candidateLine.match(VTT_TIMING_RE);
        if (match) {
          timingIdx = i;
          timingMatch = match;
          break;
        }
      }

      if (timingIdx === -1 || !timingMatch?.[1] || !timingMatch[2]) {
        continue;
      }

      const cueLines = lines.slice(timingIdx + 1);
      if (cueLines.length === 0) continue;

      const joinedRawCue = cueLines.join(' ').trim();
      const vTagMatch = joinedRawCue.match(/^<v\s+([^>]+)>([\s\S]+)$/i);
      let speaker: string | null = null;
      let text: string;

      if (vTagMatch?.[1] && vTagMatch[2]) {
        speaker = vTagMatch[1].trim();
        text = stripSubtitleMarkup(vTagMatch[2]);
      } else {
        const plainCue = stripSubtitleMarkup(joinedRawCue);
        const extracted = extractSpeakerPrefix(plainCue);
        speaker = extracted.speaker;
        text = extracted.text;
      }

      if (!text) continue;

      segments.push({
        id: `seg-${segments.length + 1}`,
        index: segments.length + 1,
        speaker,
        timestampStart: normalizeTimestamp(timingMatch[1]),
        timestampEnd: normalizeTimestamp(timingMatch[2]),
        text,
      });
    }

    if (segments.length === 0) {
      throw new TranscriptParseError(
        'Invalid WebVTT transcript: no timed cue segments were found.',
      );
    }

    return segments;
  }

  private parseSrt(content: string): TranscriptSegment[] {
    const blocks = content.split(/\n{2,}/);
    const segments: TranscriptSegment[] = [];

    for (const rawBlock of blocks) {
      const lines = rawBlock
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      if (lines.length === 0) continue;

      let timingIdx = -1;
      let timingMatch: RegExpMatchArray | null = null;
      for (let i = 0; i < Math.min(lines.length, 2); i += 1) {
        const candidateLine = lines[i] ?? '';
        const match = candidateLine.match(SRT_TIMING_RE);
        if (match) {
          timingIdx = i;
          timingMatch = match;
          break;
        }
      }

      if (timingIdx === -1 || !timingMatch?.[1] || !timingMatch[2]) {
        continue;
      }

      const cueLines = lines.slice(timingIdx + 1);
      if (cueLines.length === 0) continue;

      const plainCue = stripSubtitleMarkup(cueLines.join(' '));
      if (!plainCue) continue;

      const extracted = extractSpeakerPrefix(plainCue);

      segments.push({
        id: `seg-${segments.length + 1}`,
        index: segments.length + 1,
        speaker: extracted.speaker,
        timestampStart: normalizeTimestamp(timingMatch[1]),
        timestampEnd: normalizeTimestamp(timingMatch[2]),
        text: extracted.text,
      });
    }

    if (segments.length === 0) {
      throw new TranscriptParseError(
        'Invalid SRT transcript: no valid subtitle cue timestamps were found.',
      );
    }

    return segments;
  }

  private parsePlainOrDocumentText(content: string): TranscriptSegment[] {
    const paragraphs = content
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    const segments: TranscriptSegment[] = [];

    for (const paragraph of paragraphs) {
      const lines = paragraph
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      // If multiple lines look like sequential speaker/timestamp turns inside a single block,
      // split them into individual turns while preserving unstructured multiline paragraphs intact.
      const lineExtractions = lines.map((line) => extractSpeakerPrefix(line));
      const hasMultipleTurns =
        lines.length > 1 &&
        lineExtractions.filter((item) => item.speaker || item.timestampStart).length >= 2;

      if (hasMultipleTurns) {
        for (const item of lineExtractions) {
          if (!item.text) continue;
          segments.push({
            id: `seg-${segments.length + 1}`,
            index: segments.length + 1,
            speaker: item.speaker,
            timestampStart: item.timestampStart,
            timestampEnd: null,
            text: item.text,
          });
        }
      } else {
        const firstLine = lineExtractions[0];
        if (!firstLine) continue;
        const remainingLines = lines.slice(1).join('\n');
        const combinedText = [firstLine.text, remainingLines].filter(Boolean).join('\n');
        segments.push({
          id: `seg-${segments.length + 1}`,
          index: segments.length + 1,
          speaker: firstLine.speaker,
          timestampStart: firstLine.timestampStart,
          timestampEnd: null,
          text: combinedText,
        });
      }
    }

    return segments;
  }
}
