import { createHash } from 'node:crypto';
import {
  GeminiProviderError,
  GeminiRequirementProvider,
  getGeminiRuntimeConfig,
  sanitizeGeminiErrorMessage,
  type StructuredRequirementProvider,
} from '@/lib/ai';
import type { RequirementRepository } from '@/repositories/requirements/requirement.repository';
import type { AiExtractionRun, Requirement } from '@/types';
import { verifyRequirementEvidence } from './evidence-verifier';
import {
  consolidateAndDeduplicateRequirements,
  type CandidateExtractedRequirement,
} from './requirement-deduplicator';
import {
  RequirementAuthorizationError,
  type RequirementActorContext,
} from './requirement.service';
import { chunkTranscriptForExtraction } from './transcript-chunker';

export interface ExtractMeetingRequirementsResult {
  run: AiExtractionRun;
  reused: boolean;
  requirements: Requirement[];
  warnings: string[];
}

export class RequirementExtractionService {
  constructor(
    private readonly requirementRepository: RequirementRepository,
    private readonly providerFactory: () => StructuredRequirementProvider = () =>
      new GeminiRequirementProvider(),
    private readonly chunkSizeChars = 12_000,
  ) {}

  private buildInputHash(transcriptText: string, promptVersion: string): string {
    return createHash('sha256')
      .update(`${promptVersion}::${transcriptText.trim()}`)
      .digest('hex');
  }

  async extractFromMeeting(
    actor: RequirementActorContext,
    meetingId: string,
    options: { forceRerun?: boolean; signal?: AbortSignal } = {},
  ): Promise<ExtractMeetingRequirementsResult> {
    // 1. Load authorized meeting within active organization
    const meeting = await this.requirementRepository.getMeetingForAnalysis(
      actor.organizationId,
      meetingId,
    );
    if (!meeting) {
      throw new RequirementAuthorizationError(
        'Meeting not found in active organization.',
        404,
        'MEETING_NOT_FOUND',
      );
    }

    // 2. Verify project membership and write authorization
    const access = await this.requirementRepository.getProjectAccess(
      actor.organizationId,
      meeting.projectId,
      actor.userId,
    );
    if (!access.exists) {
      throw new RequirementAuthorizationError(
        'Project not found in active organization.',
        404,
        'PROJECT_NOT_FOUND',
      );
    }

    const canWrite =
      actor.organizationRole === 'owner' ||
      actor.organizationRole === 'admin' ||
      (actor.organizationRole !== 'viewer' &&
        (access.projectOwnerId === actor.userId ||
          access.projectCreatedBy === actor.userId ||
          access.projectMemberRole === null ||
          access.projectMemberRole === 'lead' ||
          access.projectMemberRole === 'editor'));

    if (!canWrite) {
      throw new RequirementAuthorizationError(
        'Viewers cannot trigger AI requirement extraction.',
        403,
        'FORBIDDEN',
      );
    }

    // 3. Validate transcript completeness before calling AI
    if (meeting.processingStatus !== 'completed') {
      throw new RequirementAuthorizationError(
        'Transcript ingestion must be completed before running requirement extraction.',
        400,
        'TRANSCRIPT_NOT_READY',
      );
    }

    const transcriptText = (meeting.transcriptText ?? '').trim();
    if (transcriptText.length < 30) {
      throw new RequirementAuthorizationError(
        'Meeting transcript must contain at least 30 characters of readable text.',
        400,
        'EMPTY_TRANSCRIPT',
      );
    }

    // 4. Prevent concurrent extraction runs for the same meeting
    const activeRun = await this.requirementRepository.findActiveProcessingRun(
      actor.organizationId,
      meeting.id,
    );
    if (activeRun) {
      throw new RequirementAuthorizationError(
        'An extraction run is already in progress for this meeting.',
        409,
        'EXTRACTION_IN_PROGRESS',
      );
    }

    const provider = this.providerFactory();
    const { model } = getGeminiRuntimeConfig();
    const inputHash = this.buildInputHash(transcriptText, provider.promptVersion);

    // 5. Idempotency: return existing completed run when transcript hasn't changed unless forceRerun
    if (!options.forceRerun) {
      const priorCompleted =
        await this.requirementRepository.findLatestCompletedRunByHash(
          actor.organizationId,
          meeting.id,
          inputHash,
        );
      if (priorCompleted) {
        const existingReqs = await this.requirementRepository.listByProject(
          meeting.projectId,
          { meetingId: meeting.id },
          actor.organizationId,
        );
        return {
          run: priorCompleted,
          reused: true,
          requirements: existingReqs,
          warnings: [
            'Reused completed extraction run for unchanged transcript. Choose Re-run Extraction to analyze again.',
          ],
        };
      }
    }

    const chunks = chunkTranscriptForExtraction({
      transcriptText,
      parsedSegments: meeting.parsedSegments,
      maxChunkChars: this.chunkSizeChars,
    });

    if (chunks.length === 0) {
      throw new RequirementAuthorizationError(
        'No analyzable transcript segments were found.',
        400,
        'EMPTY_TRANSCRIPT',
      );
    }

    // 6. Create tracked run record
    const run = await this.requirementRepository.createExtractionRun({
      organizationId: actor.organizationId,
      projectId: meeting.projectId,
      meetingId: meeting.id,
      provider: provider.id,
      model,
      promptVersion: provider.promptVersion,
      inputHash,
      chunkCount: chunks.length,
      createdBy: actor.userId,
    });

    const candidates: CandidateExtractedRequirement[] = [];
    const warnings = new Set<string>();
    let totalPromptTokens = 0;
    let totalCompletionTokens = 0;
    let totalTokens = 0;
    let totalLatencyMs = 0;
    let rawExtractedCount = 0;

    try {
      for (const chunk of chunks) {
        const completion = await provider.extractFromTranscriptChunk({
          meetingTitle: meeting.title,
          chunkIndex: chunk.index,
          totalChunks: chunks.length,
          chunkText: chunk.text,
          signal: options.signal,
        });

        totalPromptTokens += completion.usage.promptTokens;
        totalCompletionTokens += completion.usage.completionTokens;
        totalTokens += completion.usage.totalTokens;
        totalLatencyMs += completion.latencyMs;

        for (const w of completion.parsed.warnings) {
          warnings.add(w);
        }

        for (const item of completion.parsed.requirements) {
          rawExtractedCount += 1;
          const verified = verifyRequirementEvidence({
            quotes: item.evidenceQuotes,
            transcriptText,
            parsedSegments: meeting.parsedSegments,
            chunkIndex: chunk.index,
          });

          if (verified.discardedUnverifiedCount > 0) {
            warnings.add(
              `Discarded ${verified.discardedUnverifiedCount} unverified quotation(s) that did not match the verbatim source transcript.`,
            );
          }

          candidates.push({
            raw: item,
            evidence: verified.verifiedEvidence,
            evidenceAvailability: verified.evidenceAvailability,
            chunkIndex: chunk.index,
          });
        }
      }

      const consolidated = consolidateAndDeduplicateRequirements(candidates);
      const persisted = await this.requirementRepository.persistExtractedBatch({
        organizationId: actor.organizationId,
        projectId: meeting.projectId,
        meetingId: meeting.id,
        extractionRunId: run.id,
        actorUserId: actor.userId,
        items: consolidated,
      });

      const completedRun = await this.requirementRepository.updateExtractionRun(
        actor.organizationId,
        run.id,
        {
          status: 'completed',
          extractedCount: rawExtractedCount,
          deduplicatedCount: consolidated.length,
          usageMetadata: {
            promptTokens: totalPromptTokens,
            completionTokens: totalCompletionTokens,
            totalTokens,
            latencyMs: totalLatencyMs,
          },
          errorCode: null,
          errorMessage: null,
          completedAt: new Date().toISOString(),
        },
      );

      return {
        run: completedRun,
        reused: false,
        requirements: persisted,
        warnings: Array.from(warnings),
      };
    } catch (error) {
      const errorCode =
        error instanceof GeminiProviderError
          ? error.code
          : error instanceof RequirementAuthorizationError
            ? error.code
            : 'EXTRACTION_FAILED';
      const rawMessage =
        error instanceof Error ? error.message : 'Requirement extraction failed.';
      const safeMessage = sanitizeGeminiErrorMessage(rawMessage);
      const statusCode =
        error instanceof GeminiProviderError
          ? error.statusCode
          : error instanceof RequirementAuthorizationError
            ? error.statusCode
            : 500;

      // Never mark incomplete extraction as completed
      await this.requirementRepository
        .updateExtractionRun(actor.organizationId, run.id, {
          status: 'failed',
          extractedCount: rawExtractedCount,
          usageMetadata: {
            promptTokens: totalPromptTokens,
            completionTokens: totalCompletionTokens,
            totalTokens,
            latencyMs: totalLatencyMs,
          },
          errorCode,
          errorMessage: safeMessage,
          completedAt: new Date().toISOString(),
        })
        .catch(() => undefined);

      throw new RequirementAuthorizationError(safeMessage, statusCode, errorCode);
    }
  }
}
