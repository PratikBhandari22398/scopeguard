import type { GeminiEvidenceQuote } from '@/lib/ai/schemas/requirement-extraction';
import type { TranscriptSegment } from '@/types';
import type {
  EvidenceAvailability,
  EvidenceRole,
  EvidenceVerificationStatus,
} from '@/types/database';

export interface VerifiedEvidenceItem {
  quote: string;
  speaker: string | null;
  timestampLabel: string | null;
  segmentId: string | null;
  verificationStatus: EvidenceVerificationStatus;
  evidenceRole: EvidenceRole;
  chunkIndex: number;
}

export interface EvidenceVerificationSummary {
  verifiedEvidence: VerifiedEvidenceItem[];
  discardedUnverifiedCount: number;
  evidenceAvailability: EvidenceAvailability;
}

function normalizeForMatch(text: string): {
  normalized: string;
  indexMap: number[];
} {
  const indexMap: number[] = [];
  let normalized = '';
  let lastWasSpace = true;

  for (let i = 0; i < text.length; i += 1) {
    let ch = text[i] ?? '';
    if (ch === '“' || ch === '”') ch = '"';
    if (ch === '‘' || ch === '’') ch = "'";
    if (ch === '—' || ch === '–') ch = '-';

    if (/\s/.test(ch)) {
      if (!lastWasSpace) {
        normalized += ' ';
        indexMap.push(i);
        lastWasSpace = true;
      }
    } else {
      normalized += ch.toLowerCase();
      indexMap.push(i);
      lastWasSpace = false;
    }
  }

  return { normalized: normalized.trim(), indexMap };
}

function findVerbatimInText(
  haystack: string,
  candidateQuote: string,
): { exactSlice: string; status: 'verified_exact' | 'verified_normalized' } | null {
  const trimmed = candidateQuote.trim();
  if (trimmed.length < 3) return null;

  // 1. Exact character-for-character match
  const exactIdx = haystack.indexOf(trimmed);
  if (exactIdx !== -1) {
    return {
      exactSlice: haystack.slice(exactIdx, exactIdx + trimmed.length),
      status: 'verified_exact',
    };
  }

  // 2. Normalized whitespace/punctuation match -> slice ORIGINAL source chars
  const { normalized: hayNorm, indexMap } = normalizeForMatch(haystack);
  const { normalized: needleNorm } = normalizeForMatch(trimmed);
  if (needleNorm.length < 4) return null;

  const normIdx = hayNorm.indexOf(needleNorm);
  if (normIdx === -1) return null;

  const startOriginal = indexMap[normIdx];
  const endNormIdx = normIdx + needleNorm.length - 1;
  const endOriginal = indexMap[endNormIdx];
  if (startOriginal === undefined || endOriginal === undefined) return null;

  return {
    exactSlice: haystack.slice(startOriginal, endOriginal + 1).trim(),
    status: 'verified_normalized',
  };
}

export function verifyRequirementEvidence(params: {
  quotes: GeminiEvidenceQuote[];
  transcriptText: string;
  parsedSegments?: TranscriptSegment[];
  chunkIndex: number;
}): EvidenceVerificationSummary {
  const verifiedEvidence: VerifiedEvidenceItem[] = [];
  let discardedUnverifiedCount = 0;
  const seenQuotes = new Set<string>();
  const segments = params.parsedSegments ?? [];

  for (const item of params.quotes) {
    let matchedSegment: TranscriptSegment | null = null;
    let matchResult: {
      exactSlice: string;
      status: 'verified_exact' | 'verified_normalized';
    } | null = null;

    // Prefer checking anchored segment first if provided
    if (item.segmentId) {
      const anchored = segments.find((s) => s.id === item.segmentId);
      if (anchored) {
        const hit = findVerbatimInText(anchored.text, item.quote);
        if (hit) {
          matchedSegment = anchored;
          matchResult = hit;
        }
      }
    }

    // Search all parsed segments
    if (!matchResult && segments.length > 0) {
      for (const seg of segments) {
        const hit = findVerbatimInText(seg.text, item.quote);
        if (hit) {
          matchedSegment = seg;
          matchResult = hit;
          break;
        }
      }
    }

    // Fallback: search full raw transcript text (handles quotes spanning lines)
    if (!matchResult) {
      const fullHit = findVerbatimInText(params.transcriptText, item.quote);
      if (fullHit) {
        matchResult = fullHit;
      }
    }

    if (!matchResult) {
      discardedUnverifiedCount += 1;
      continue;
    }

    const dedupeKey = matchResult.exactSlice.toLowerCase();
    if (seenQuotes.has(dedupeKey)) continue;
    seenQuotes.add(dedupeKey);

    verifiedEvidence.push({
      quote: matchResult.exactSlice,
      speaker: matchedSegment?.speaker ?? item.speaker ?? null,
      timestampLabel: matchedSegment?.timestampStart ?? item.timestampLabel ?? null,
      segmentId: matchedSegment?.id ?? item.segmentId ?? null,
      verificationStatus: matchResult.status,
      evidenceRole: item.role ?? 'supporting',
      chunkIndex: params.chunkIndex,
    });
  }

  let evidenceAvailability: EvidenceAvailability = 'none';
  if (verifiedEvidence.length > 0) {
    const allExact = verifiedEvidence.every(
      (e) => e.verificationStatus === 'verified_exact',
    );
    evidenceAvailability = allExact ? 'verified' : 'partial';
  }

  return {
    verifiedEvidence,
    discardedUnverifiedCount,
    evidenceAvailability,
  };
}
