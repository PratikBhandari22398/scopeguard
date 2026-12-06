import { sanitizePlainText } from '@/lib/security/sanitize';
import { validateMeetingUploadFile } from '@/lib/security/upload';
import {
  createMeetingBodySchema,
  meetingListQuerySchema,
  updateMeetingSchema,
} from '@/lib/validations/meeting';
import type {
  MeetingRepository,
  ProjectAccessRecord,
} from '@/repositories/meetings/meeting.repository';
import type {
  CreateMeetingInput,
  Meeting,
  MeetingListQuery,
  MeetingSource,
  PaginatedMeetingsResult,
  TranscriptMetadata,
  TranscriptSegment,
  UpdateMeetingInput,
} from '@/types';
import type { OrgMemberRole, ProjectSourceType } from '@/types/database';
import {
  FileStorageError,
  FileStorageService,
  type MeetingFileStorage,
} from './file-storage.service';
import {
  TranscriptExtractionError,
  TranscriptExtractionService,
} from './transcript-extraction.service';
import { TranscriptParseError, TranscriptParser } from './transcript-parser';

export class MeetingAuthorizationError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly meeting?: Meeting;
  readonly source?: MeetingSource;

  constructor(
    message: string,
    statusCode = 403,
    code = 'MEETING_ERROR',
    context?: { meeting?: Meeting; source?: MeetingSource },
  ) {
    super(message);
    this.name = 'MeetingAuthorizationError';
    this.statusCode = statusCode;
    this.code = code;
    this.meeting = context?.meeting;
    this.source = context?.source;
  }
}

export interface MeetingActorContext {
  userId: string;
  organizationId: string;
  organizationRole: OrgMemberRole;
}

export interface MeetingTranscriptViewResult {
  meetingId: string;
  projectId: string;
  title: string;
  processingStatus: string;
  processingError: string | null;
  sourceType: ProjectSourceType;
  transcriptText: string | null;
  parsedSegments: TranscriptSegment[];
  transcriptMetadata: TranscriptMetadata | null;
  originalFilePath: string | null;
  sources: MeetingSource[];
}

export class MeetingService {
  constructor(
    private readonly meetingRepository: MeetingRepository,
    private readonly storageService: MeetingFileStorage = new FileStorageService(),
    private readonly extractionService = new TranscriptExtractionService(),
    private readonly parser = new TranscriptParser(),
  ) {}

  private canWriteProject(
    actor: MeetingActorContext,
    access: ProjectAccessRecord,
  ): boolean {
    if (actor.organizationRole === 'owner' || actor.organizationRole === 'admin') {
      return true;
    }
    if (actor.organizationRole === 'viewer') return false;
    if (
      access.projectOwnerId === actor.userId ||
      access.projectCreatedBy === actor.userId
    ) {
      return true;
    }
    return (
      access.projectMemberRole === null ||
      access.projectMemberRole === 'lead' ||
      access.projectMemberRole === 'editor'
    );
  }

  private canAdminProject(
    actor: MeetingActorContext,
    access: ProjectAccessRecord,
  ): boolean {
    if (actor.organizationRole === 'owner' || actor.organizationRole === 'admin') {
      return true;
    }
    if (
      access.projectOwnerId === actor.userId ||
      access.projectCreatedBy === actor.userId
    ) {
      return true;
    }
    return access.projectMemberRole === 'lead';
  }

  private async requireProjectReadAccess(
    actor: MeetingActorContext,
    projectId: string,
  ): Promise<ProjectAccessRecord> {
    const access = await this.meetingRepository.getProjectAccess(
      actor.organizationId,
      projectId,
      actor.userId,
    );
    if (!access.exists) {
      throw new MeetingAuthorizationError(
        'Project not found in active organization.',
        404,
        'PROJECT_NOT_FOUND',
      );
    }
    return access;
  }

  private async requireMeetingReadAccess(
    actor: MeetingActorContext,
    meetingId: string,
  ): Promise<{ meeting: Meeting; access: ProjectAccessRecord }> {
    const meeting = await this.meetingRepository.findById(
      actor.organizationId,
      meetingId,
    );
    if (!meeting) {
      throw new MeetingAuthorizationError(
        'Meeting not found in active organization.',
        404,
        'MEETING_NOT_FOUND',
      );
    }

    const access = await this.requireProjectReadAccess(actor, meeting.projectId);
    return { meeting, access };
  }

  async listOrganizationMeetings(
    actor: MeetingActorContext,
    query: MeetingListQuery = {},
  ): Promise<PaginatedMeetingsResult> {
    const validated = meetingListQuerySchema.parse(query);
    return this.meetingRepository.listByOrganization(actor.organizationId, validated);
  }

  async listProjectMeetings(
    actor: MeetingActorContext,
    projectId: string,
    query: MeetingListQuery = {},
  ): Promise<PaginatedMeetingsResult> {
    await this.requireProjectReadAccess(actor, projectId);
    const validated = meetingListQuerySchema.parse(query);
    return this.meetingRepository.listByProject(
      actor.organizationId,
      projectId,
      validated,
    );
  }

  async getMeeting(actor: MeetingActorContext, meetingId: string): Promise<Meeting> {
    const { meeting } = await this.requireMeetingReadAccess(actor, meetingId);
    return meeting;
  }

  async createMeeting(
    actor: MeetingActorContext,
    projectId: string,
    input: Omit<CreateMeetingInput, 'projectId'>,
  ): Promise<Meeting> {
    const access = await this.requireProjectReadAccess(actor, projectId);
    if (!this.canWriteProject(actor, access)) {
      throw new MeetingAuthorizationError(
        'Viewers cannot create meetings in this project.',
        403,
        'FORBIDDEN',
      );
    }

    const validated = createMeetingBodySchema.parse(input);
    const created = await this.meetingRepository.create(
      actor.organizationId,
      projectId,
      actor.userId,
      {
        title: validated.title,
        meetingDate: validated.meetingDate ?? validated.heldAt ?? null,
        duration: validated.duration ?? null,
        platform: validated.platform,
        description: validated.description ?? null,
        sourceType: validated.sourceType,
        participants: validated.participants,
        processingStatus: validated.transcriptText ? 'processing' : 'pending',
      },
    );

    if (validated.transcriptText && validated.transcriptText.trim().length > 0) {
      if (validated.transcriptText.trim().length < 20) {
        await this.meetingRepository.update(actor.organizationId, created.id, {
          processingStatus: 'failed',
          processingError: 'Pasted transcript must contain at least 20 characters.',
        });
        throw new MeetingAuthorizationError(
          'Pasted transcript must contain at least 20 characters.',
          400,
          'INVALID_TRANSCRIPT',
        );
      }

      const ingested = await this.ingestPastedTranscript(actor, created.id, {
        transcriptText: validated.transcriptText,
        sourceLabel: `${created.title} (Pasted Transcript)`,
      });
      return ingested;
    }

    return created;
  }

  async updateMeeting(
    actor: MeetingActorContext,
    meetingId: string,
    input: UpdateMeetingInput,
  ): Promise<Meeting> {
    const { meeting, access } = await this.requireMeetingReadAccess(actor, meetingId);
    if (!this.canWriteProject(actor, access)) {
      throw new MeetingAuthorizationError(
        'Viewers cannot update meetings in this project.',
        403,
        'FORBIDDEN',
      );
    }

    const validated = updateMeetingSchema.parse(input);
    return this.meetingRepository.update(actor.organizationId, meeting.id, validated);
  }

  async deleteMeeting(
    actor: MeetingActorContext,
    meetingId: string,
  ): Promise<{ mode: 'deleted' }> {
    const { meeting, access } = await this.requireMeetingReadAccess(actor, meetingId);
    if (!this.canAdminProject(actor, access)) {
      throw new MeetingAuthorizationError(
        'Only organization owners/admins or project leads can delete meetings.',
        403,
        'FORBIDDEN',
      );
    }

    const { deletedStoragePaths } = await this.meetingRepository.deleteMeeting(
      actor.organizationId,
      meeting.id,
    );

    for (const storagePath of deletedStoragePaths) {
      try {
        await this.storageService.deleteSource(storagePath);
      } catch {
        // DB record is already removed; avoid hiding successful meeting deletion if storage cleanup races
      }
    }

    return { mode: 'deleted' };
  }

  async getTranscript(
    actor: MeetingActorContext,
    meetingId: string,
  ): Promise<MeetingTranscriptViewResult> {
    const { meeting } = await this.requireMeetingReadAccess(actor, meetingId);
    return {
      meetingId: meeting.id,
      projectId: meeting.projectId,
      title: meeting.title,
      processingStatus: meeting.processingStatus ?? meeting.status,
      processingError: meeting.processingError ?? null,
      sourceType: meeting.sourceType,
      transcriptText: meeting.transcriptText ?? null,
      parsedSegments: meeting.parsedSegments ?? [],
      transcriptMetadata: meeting.transcriptMetadata ?? null,
      originalFilePath: meeting.originalFilePath ?? meeting.transcriptStoragePath ?? null,
      sources: meeting.sources ?? [],
    };
  }

  async getAuthorizedSourceDownloadUrl(
    actor: MeetingActorContext,
    meetingId: string,
    sourceId: string,
  ): Promise<{ signedUrl: string; filename: string; expiresInSeconds: number }> {
    const { meeting } = await this.requireMeetingReadAccess(actor, meetingId);
    const source = await this.meetingRepository.findSourceById(
      actor.organizationId,
      meeting.id,
      sourceId,
    );

    if (!source || !source.storagePath) {
      throw new MeetingAuthorizationError(
        'Stored source file not found for this meeting.',
        404,
        'SOURCE_NOT_FOUND',
      );
    }

    if (!source.storagePath.startsWith(`${actor.organizationId}/${meeting.projectId}/`)) {
      throw new MeetingAuthorizationError(
        'Source path is outside active tenant scope.',
        403,
        'FORBIDDEN',
      );
    }

    const signedUrl = await this.storageService.createSignedDownloadUrl(
      source.storagePath,
      120,
    );

    return {
      signedUrl,
      filename: source.originalFilename ?? 'meeting-source',
      expiresInSeconds: 120,
    };
  }

  async ingestPastedTranscript(
    actor: MeetingActorContext,
    meetingId: string,
    input: { transcriptText: string; sourceLabel?: string },
  ): Promise<Meeting> {
    const { meeting, access } = await this.requireMeetingReadAccess(actor, meetingId);
    if (!this.canWriteProject(actor, access)) {
      throw new MeetingAuthorizationError(
        'Viewers cannot submit transcripts for this meeting.',
        403,
        'FORBIDDEN',
      );
    }

    const sanitized = sanitizePlainText(input.transcriptText, 250_000);
    if (sanitized.length < 20) {
      throw new MeetingAuthorizationError(
        'Transcript text must contain at least 20 readable characters.',
        400,
        'INVALID_TRANSCRIPT',
      );
    }

    await this.meetingRepository.update(actor.organizationId, meeting.id, {
      processingStatus: 'processing',
      processingError: null,
    });

    const sourceRecord = await this.meetingRepository.createSource({
      projectId: meeting.projectId,
      organizationId: actor.organizationId,
      meetingId: meeting.id,
      sourceType: 'manual_transcript',
      label: input.sourceLabel?.trim() || `${meeting.title} (Pasted Transcript)`,
      storageBucket: 'meeting-sources',
      storagePath: null,
      originalFilename: null,
      mimeType: 'text/plain',
      fileSizeBytes: Buffer.byteLength(sanitized, 'utf8'),
      processingStatus: 'processing',
      createdBy: actor.userId,
    });

    try {
      const parsed = this.parser.parse(sanitized, {
        format: 'pasted',
        mimeType: 'text/plain',
        fileSizeBytes: Buffer.byteLength(sanitized, 'utf8'),
        extractedBy: 'manual-paste',
      });

      await this.meetingRepository.updateSource(actor.organizationId, sourceRecord.id, {
        processingStatus: 'completed',
        processingError: null,
        extractedText: parsed.normalizedText,
        metadata: parsed.metadata as unknown as Record<string, unknown>,
      });

      return await this.meetingRepository.update(actor.organizationId, meeting.id, {
        sourceId: sourceRecord.id,
        sourceType: 'manual_transcript',
        transcriptText: parsed.normalizedText,
        parsedSegments: parsed.segments,
        transcriptMetadata: parsed.metadata,
        processingStatus: 'completed',
        processingError: null,
      });
    } catch (error) {
      const message =
        error instanceof TranscriptParseError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Unable to parse pasted transcript.';

      const failedSource = await this.meetingRepository.updateSource(
        actor.organizationId,
        sourceRecord.id,
        {
          processingStatus: 'failed',
          processingError: message,
        },
      );
      const failedMeeting = await this.meetingRepository.update(
        actor.organizationId,
        meeting.id,
        {
          sourceId: failedSource.id,
          processingStatus: 'failed',
          processingError: message,
        },
      );

      throw new MeetingAuthorizationError(message, 422, 'TRANSCRIPT_PARSE_FAILED', {
        meeting: failedMeeting,
        source: failedSource,
      });
    }
  }

  async ingestUploadedSource(
    actor: MeetingActorContext,
    meetingId: string,
    fileInput: {
      filename: string;
      mimeType: string;
      size: number;
      buffer: Uint8Array;
    },
  ): Promise<{ meeting: Meeting; source: MeetingSource }> {
    const { meeting, access } = await this.requireMeetingReadAccess(actor, meetingId);
    if (!this.canWriteProject(actor, access)) {
      throw new MeetingAuthorizationError(
        'Viewers cannot upload source files for this meeting.',
        403,
        'FORBIDDEN',
      );
    }

    const validation = validateMeetingUploadFile({
      name: fileInput.filename,
      size: fileInput.size,
      type: fileInput.mimeType,
    });

    if (!validation.valid || validation.kind === 'unknown') {
      throw new MeetingAuthorizationError(
        validation.error ?? 'Unsupported or invalid upload file.',
        400,
        'INVALID_UPLOAD_FILE',
      );
    }

    const sourceType: ProjectSourceType =
      validation.kind === 'audio'
        ? 'audio_upload'
        : validation.kind === 'document'
          ? 'document'
          : 'uploaded_transcript';

    const contentType = validation.canonicalMimeType ?? fileInput.mimeType;

    // Step 1: Persist original file in private tenant-scoped storage before processing
    let uploaded: { bucket: string; path: string };
    try {
      uploaded = await this.storageService.uploadSource({
        organizationId: actor.organizationId,
        projectId: meeting.projectId,
        meetingId: meeting.id,
        filename: fileInput.filename,
        contentType,
        buffer: fileInput.buffer,
      });
    } catch (error) {
      const msg =
        error instanceof FileStorageError
          ? error.message
          : 'Failed to store uploaded file safely.';
      throw new MeetingAuthorizationError(msg, 500, 'STORAGE_UPLOAD_FAILED');
    }

    // Step 2: Record pending -> processing state
    await this.meetingRepository.update(actor.organizationId, meeting.id, {
      processingStatus: 'processing',
      processingError: null,
      sourceType,
      originalFilePath: uploaded.path,
    });

    const sourceRecord = await this.meetingRepository.createSource({
      projectId: meeting.projectId,
      organizationId: actor.organizationId,
      meetingId: meeting.id,
      sourceType,
      label: fileInput.filename,
      storageBucket: uploaded.bucket,
      storagePath: uploaded.path,
      originalFilename: fileInput.filename,
      mimeType: contentType,
      fileSizeBytes: fileInput.size,
      processingStatus: validation.kind === 'audio' ? 'pending' : 'processing',
      createdBy: actor.userId,
      metadata: {
        extension: validation.extension ?? null,
        kind: validation.kind,
      },
    });

    // Step 3: Audio interface is prepared only (never fabricates transcripts)
    if (validation.kind === 'audio') {
      const updatedMeeting = await this.meetingRepository.update(
        actor.organizationId,
        meeting.id,
        {
          sourceId: sourceRecord.id,
          sourceType: 'audio_upload',
          originalFilePath: uploaded.path,
          processingStatus: 'pending',
          processingError: null,
        },
      );
      return { meeting: updatedMeeting, source: sourceRecord };
    }

    // Step 4: Server-side extraction & normalization
    return this.runExtractionAndFinalize(
      actor.organizationId,
      meeting.id,
      sourceRecord,
      {
        filename: fileInput.filename,
        mimeType: contentType,
        size: fileInput.size,
        buffer: fileInput.buffer,
      },
      sourceType,
      uploaded.path,
    );
  }

  async retrySourceProcessing(
    actor: MeetingActorContext,
    meetingId: string,
    sourceId?: string,
  ): Promise<{ meeting: Meeting; source: MeetingSource }> {
    const { meeting, access } = await this.requireMeetingReadAccess(actor, meetingId);
    if (!this.canWriteProject(actor, access)) {
      throw new MeetingAuthorizationError(
        'Viewers cannot retry meeting transcript processing.',
        403,
        'FORBIDDEN',
      );
    }

    const sources = await this.meetingRepository.listSourcesByMeeting(
      actor.organizationId,
      meeting.id,
    );
    const targetSource = sourceId
      ? sources.find((s) => s.id === sourceId)
      : (sources.find((s) => Boolean(s.storagePath)) ?? sources[0]);

    if (!targetSource) {
      throw new MeetingAuthorizationError(
        'No uploaded source found to retry for this meeting.',
        404,
        'SOURCE_NOT_FOUND',
      );
    }

    // Retry pasted source
    if (!targetSource.storagePath) {
      const textToReprocess = meeting.transcriptText ?? targetSource.extractedText;
      if (!textToReprocess) {
        throw new MeetingAuthorizationError(
          'No stored file or transcript text available to retry.',
          400,
          'NOTHING_TO_RETRY',
        );
      }
      const updated = await this.ingestPastedTranscript(actor, meeting.id, {
        transcriptText: textToReprocess,
        sourceLabel: targetSource.label,
      });
      return { meeting: updated, source: targetSource };
    }

    // Download stored binary from private storage and re-run extraction
    await this.meetingRepository.update(actor.organizationId, meeting.id, {
      processingStatus: 'processing',
      processingError: null,
    });
    const processingSource = await this.meetingRepository.updateSource(
      actor.organizationId,
      targetSource.id,
      {
        processingStatus: 'processing',
        processingError: null,
      },
    );

    const buffer = await this.storageService.downloadSource(targetSource.storagePath);
    return this.runExtractionAndFinalize(
      actor.organizationId,
      meeting.id,
      processingSource,
      {
        filename: targetSource.originalFilename ?? targetSource.label,
        mimeType: targetSource.mimeType ?? '',
        size: targetSource.fileSizeBytes ?? buffer.byteLength,
        buffer,
      },
      targetSource.sourceType,
      targetSource.storagePath,
    );
  }

  private async runExtractionAndFinalize(
    organizationId: string,
    meetingId: string,
    sourceRecord: MeetingSource,
    fileInput: {
      filename: string;
      mimeType: string;
      size: number;
      buffer: Uint8Array;
    },
    sourceType: ProjectSourceType,
    storagePath: string,
  ): Promise<{ meeting: Meeting; source: MeetingSource }> {
    try {
      const extracted = await this.extractionService.extract(fileInput);
      if (!extracted.parsed) {
        throw new TranscriptExtractionError(
          'No transcript content produced by extractor.',
        );
      }

      const completedSource = await this.meetingRepository.updateSource(
        organizationId,
        sourceRecord.id,
        {
          processingStatus: 'completed',
          processingError: null,
          extractedText: extracted.parsed.normalizedText,
          metadata: extracted.parsed.metadata as unknown as Record<string, unknown>,
        },
      );

      const completedMeeting = await this.meetingRepository.update(
        organizationId,
        meetingId,
        {
          sourceId: completedSource.id,
          sourceType,
          originalFilePath: storagePath,
          transcriptText: extracted.parsed.normalizedText,
          parsedSegments: extracted.parsed.segments,
          transcriptMetadata: extracted.parsed.metadata,
          processingStatus: 'completed',
          processingError: null,
        },
      );

      return { meeting: completedMeeting, source: completedSource };
    } catch (error) {
      const failureMessage =
        error instanceof TranscriptExtractionError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'Source text extraction failed.';

      const failedSource = await this.meetingRepository.updateSource(
        organizationId,
        sourceRecord.id,
        {
          processingStatus: 'failed',
          processingError: failureMessage,
        },
      );

      const failedMeeting = await this.meetingRepository.update(
        organizationId,
        meetingId,
        {
          sourceId: failedSource.id,
          sourceType,
          originalFilePath: storagePath,
          processingStatus: 'failed',
          processingError: failureMessage,
        },
      );

      throw new MeetingAuthorizationError(failureMessage, 422, 'EXTRACTION_FAILED', {
        meeting: failedMeeting,
        source: failedSource,
      });
    }
  }
}
