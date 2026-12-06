import type { GeminiExtractedRequirement } from '@/lib/ai/schemas/requirement-extraction';
import type {
  EvidenceAvailability,
  RequirementExtractionStatus,
  RequirementStatus,
} from '@/types/database';
import type { VerifiedEvidenceItem } from './evidence-verifier';

export interface CandidateExtractedRequirement {
  raw: GeminiExtractedRequirement;
  evidence: VerifiedEvidenceItem[];
  evidenceAvailability: EvidenceAvailability;
  chunkIndex: number;
}

export interface ConsolidatedRequirement {
  dedupeKey: string;
  title: string;
  description: string;
  category: string;
  extractionStatus: RequirementExtractionStatus;
  status: RequirementStatus;
  aiConfidence: number;
  evidenceAvailability: EvidenceAvailability;
  contradictionSummary: string | null;
  evidence: VerifiedEvidenceItem[];
  originalAiPayload: Record<string, unknown>;
}

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'for',
  'to',
  'of',
  'in',
  'on',
  'with',
  'by',
  'must',
  'should',
  'shall',
  'will',
  'need',
  'needs',
  'client',
  'user',
  'users',
  'system',
  'support',
  'require',
  'required',
]);

export function buildRequirementDedupeKey(category: string, title: string): string {
  const tokens = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));

  const stem =
    tokens.length > 0
      ? tokens.slice(0, 8).join('-')
      : title
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '')
          .slice(0, 32);
  return `${category}:${stem}`.slice(0, 120);
}

function tokenSet(title: string): Set<string> {
  return new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2 && !STOP_WORDS.has(t)),
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

function hasContradictingStance(
  a: RequirementExtractionStatus,
  b: RequirementExtractionStatus,
): boolean {
  if (a === 'contradictory' || b === 'contradictory') return true;
  const positive = new Set<RequirementExtractionStatus>([
    'explicitly_approved',
    'requested',
    'proposed',
  ]);
  const negative = new Set<RequirementExtractionStatus>(['rejected']);
  return (positive.has(a) && negative.has(b)) || (negative.has(a) && positive.has(b));
}

export function mapExtractionToRequirementStatus(
  extractionStatus: RequirementExtractionStatus,
  evidenceAvailability: EvidenceAvailability,
): RequirementStatus {
  if (extractionStatus === 'contradictory') return 'contradictory';
  if (extractionStatus === 'unclear') return 'unclear';
  if (evidenceAvailability === 'none') return 'missing';
  // Even explicitly_approved in AI output awaits internal human verification & formal sign-off
  return 'pending';
}

export function consolidateAndDeduplicateRequirements(
  candidates: CandidateExtractedRequirement[],
): ConsolidatedRequirement[] {
  const consolidated: Array<{
    item: ConsolidatedRequirement;
    tokens: Set<string>;
  }> = [];

  for (const candidate of candidates) {
    const key = buildRequirementDedupeKey(candidate.raw.category, candidate.raw.title);
    const candidateTokens = tokenSet(candidate.raw.title);

    const existingEntry = consolidated.find((entry) => {
      if (entry.item.dedupeKey === key) return true;
      if (entry.item.category === candidate.raw.category) {
        return jaccardSimilarity(entry.tokens, candidateTokens) >= 0.72;
      }
      return jaccardSimilarity(entry.tokens, candidateTokens) >= 0.85;
    });

    const hasConflictingQuote = candidate.evidence.some(
      (ev) => ev.evidenceRole === 'conflicting',
    );
    const candidateStatus: RequirementExtractionStatus = hasConflictingQuote
      ? 'contradictory'
      : candidate.raw.extractionStatus;

    if (!existingEntry) {
      const mergedAvailability = candidate.evidenceAvailability;
      consolidated.push({
        tokens: candidateTokens,
        item: {
          dedupeKey: key,
          title: candidate.raw.title,
          description: candidate.raw.description,
          category: candidate.raw.category,
          extractionStatus: candidateStatus,
          status: mapExtractionToRequirementStatus(candidateStatus, mergedAvailability),
          aiConfidence: candidate.raw.aiConfidence,
          evidenceAvailability: mergedAvailability,
          contradictionSummary: candidate.raw.contradictionSummary ?? null,
          evidence: [...candidate.evidence],
          originalAiPayload: {
            sourceTitle: candidate.raw.title,
            sourceDescription: candidate.raw.description,
            sourceCategory: candidate.raw.category,
            initialExtractionStatus: candidateStatus,
            chunkIndices: [candidate.chunkIndex],
          },
        },
      });
      continue;
    }

    const target = existingEntry.item;

    // Merge unique evidence quotes across chunks without dropping any source
    const seenQuotes = new Set(target.evidence.map((e) => e.quote.toLowerCase()));
    const incomingContradicts = hasContradictingStance(
      target.extractionStatus,
      candidateStatus,
    );

    for (const ev of candidate.evidence) {
      const lower = ev.quote.toLowerCase();
      if (!seenQuotes.has(lower)) {
        seenQuotes.add(lower);
        target.evidence.push(
          incomingContradicts && ev.evidenceRole === 'supporting'
            ? { ...ev, evidenceRole: 'conflicting' }
            : ev,
        );
      }
    }

    // Recompute evidence availability conservatively across merged evidence
    if (target.evidence.length === 0) {
      target.evidenceAvailability = 'none';
    } else if (target.evidence.every((e) => e.verificationStatus === 'verified_exact')) {
      target.evidenceAvailability = 'verified';
    } else {
      target.evidenceAvailability = 'partial';
    }

    if (incomingContradicts) {
      target.extractionStatus = 'contradictory';
      target.contradictionSummary =
        candidate.raw.contradictionSummary ||
        target.contradictionSummary ||
        `Conflicting statements recorded across transcript chunks (${target.title}).`;
    } else if (
      target.extractionStatus === 'discussed' &&
      candidateStatus !== 'discussed'
    ) {
      target.extractionStatus = candidateStatus;
    }

    if (candidate.raw.description.length > target.description.length) {
      target.description = candidate.raw.description;
    }

    target.aiConfidence = Number(
      Math.max(target.aiConfidence, candidate.raw.aiConfidence).toFixed(3),
    );
    target.status = mapExtractionToRequirementStatus(
      target.extractionStatus,
      target.evidenceAvailability,
    );

    const prevChunks = Array.isArray(target.originalAiPayload.chunkIndices)
      ? (target.originalAiPayload.chunkIndices as number[])
      : [];
    if (!prevChunks.includes(candidate.chunkIndex)) {
      target.originalAiPayload.chunkIndices = [...prevChunks, candidate.chunkIndex];
    }
  }

  return consolidated.map((entry) => entry.item);
}
