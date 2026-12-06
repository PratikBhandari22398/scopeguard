import { describe, expect, it, vi } from 'vitest';
import type {
  MeetingRepository,
  ProjectAccessRecord,
} from '@/repositories/meetings/meeting.repository';
import type { MeetingFileStorage } from '@/services/meetings/file-storage.service';
import {
  MeetingAuthorizationError,
  MeetingService,
} from '@/services/meetings/meeting.service';
import type { Meeting, MeetingSource } from '@/types';
import type { ProjectMemberRole } from '@/types/database';

const ORG_A = '11111111-1111-4111-8111-111111111111';
const ORG_B = '22222222-2222-4222-8222-222222222222';
const PROJECT_1 = '33333333-3333-4333-8333-333333333333';
const MEETING_1 = '44444444-4444-4444-8444-444444444444';
const SOURCE_1 = '55555555-5555-4555-8555-555555555555';
const USER_OWNER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_MEMBER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function makeMeeting(overrides: Partial<Meeting> = {}): Meeting {
  return {
    id: MEETING_1,
    projectId: PROJECT_1,
    organizationId: ORG_A,
    sourceId: null,
    sourceType: 'manual_transcript',
    title: 'Kickoff Alignment',
    heldAt: '2026-12-06T10:00:00.000Z',
    meetingDate: '2026-12-06T10:00:00.000Z',
    duration: 45,
    platform: 'google_meet',
    description: 'Initial stakeholder alignment call',
    status: 'pending',
    processingStatus: 'pending',
    processingError: null,
    transcriptStoragePath: null,
    originalFilePath: null,
    transcriptPreview: null,
    transcriptText: null,
    parsedSegments: [],
    transcriptMetadata: null,
    summary: null,
    participants: ['Maya Patel', 'Pratik Bhandari'],
    createdBy: USER_OWNER,
    createdAt: '2026-12-06T10:00:00.000Z',
    updatedAt: '2026-12-06T10:00:00.000Z',
    sources: [],
    ...overrides,
  };
}

function makeHarness(options?: {
  meeting?: Meeting | null;
  sources?: MeetingSource[];
  projectRole?: ProjectMemberRole | null;
  storedFileBytes?: Uint8Array;
}) {
  let storedMeeting = options?.meeting === undefined ? makeMeeting() : options.meeting;
  const storedSources: MeetingSource[] = options?.sources ? [...options.sources] : [];
  let fileBytes = options?.storedFileBytes ?? new Uint8Array();

  const repo: MeetingRepository = {
    getProjectAccess: vi.fn(async (orgId, projId): Promise<ProjectAccessRecord> => {
      if (orgId !== ORG_A || projId !== PROJECT_1) {
        return {
          exists: false,
          projectOwnerId: null,
          projectCreatedBy: null,
          projectMemberRole: null,
        };
      }
      return {
        exists: true,
        projectOwnerId: USER_OWNER,
        projectCreatedBy: USER_OWNER,
        projectMemberRole: options?.projectRole ?? null,
      };
    }),
    listByOrganization: vi.fn(async () => ({
      items: storedMeeting ? [storedMeeting] : [],
      total: storedMeeting ? 1 : 0,
      page: 1,
      pageSize: 10,
      totalPages: 1,
    })),
    listByProject: vi.fn(async () => ({
      items: storedMeeting ? [storedMeeting] : [],
      total: storedMeeting ? 1 : 0,
      page: 1,
      pageSize: 10,
      totalPages: 1,
    })),
    findById: vi.fn(async (orgId, id) => {
      if (
        !storedMeeting ||
        storedMeeting.organizationId !== orgId ||
        storedMeeting.id !== id
      ) {
        return null;
      }
      return { ...storedMeeting, sources: [...storedSources] };
    }),
    create: vi.fn(async (orgId, projectId, actorUserId, input) => {
      storedMeeting = makeMeeting({
        organizationId: orgId,
        projectId,
        createdBy: actorUserId,
        title: input.title,
        duration: input.duration ?? null,
        platform: input.platform ?? 'manual',
        sourceType: input.sourceType ?? 'manual_transcript',
        processingStatus: input.processingStatus ?? 'pending',
        status: input.processingStatus ?? 'pending',
        participants: input.participants ?? [],
      });
      return storedMeeting;
    }),
    update: vi.fn(async (_orgId, _id, patch) => {
      if (!storedMeeting) throw new Error('Meeting missing');
      const next: Meeting = {
        ...storedMeeting,
        ...patch,
        status: patch.processingStatus ?? storedMeeting.status,
      };
      storedMeeting = next;
      return { ...next, sources: [...storedSources] };
    }),
    deleteMeeting: vi.fn(async () => {
      const deletedStoragePaths = storedSources
        .map((s) => s.storagePath)
        .filter((p): p is string => Boolean(p));
      storedMeeting = null;
      storedSources.length = 0;
      return { deletedStoragePaths };
    }),
    listSourcesByMeeting: vi.fn(async () => [...storedSources]),
    findSourceById: vi.fn(
      async (_orgId, _meetingId, sourceId) =>
        storedSources.find((s) => s.id === sourceId) ?? null,
    ),
    createSource: vi.fn(async (input) => {
      const record: MeetingSource = {
        id: SOURCE_1,
        projectId: input.projectId,
        organizationId: input.organizationId,
        meetingId: input.meetingId,
        sourceType: input.sourceType,
        label: input.label,
        storageBucket: input.storageBucket,
        storagePath: input.storagePath,
        originalFilename: input.originalFilename,
        mimeType: input.mimeType,
        fileSizeBytes: input.fileSizeBytes,
        processingStatus: input.processingStatus,
        processingError: input.processingError ?? null,
        extractedText: input.extractedText ?? null,
        metadata: input.metadata ?? {},
        createdBy: input.createdBy,
        createdAt: '2026-12-06T10:00:00.000Z',
        updatedAt: '2026-12-06T10:00:00.000Z',
      };
      storedSources.unshift(record);
      return record;
    }),
    updateSource: vi.fn(async (_orgId, sourceId, patch) => {
      const idx = storedSources.findIndex((s) => s.id === sourceId);
      const current = storedSources[idx];
      if (!current) throw new Error('Source missing');
      const updated: MeetingSource = {
        ...current,
        ...patch,
      };
      storedSources[idx] = updated;
      return updated;
    }),
  };

  const storage: MeetingFileStorage = {
    buildScopedPath: ({ organizationId, projectId, meetingId, filename }) =>
      `${organizationId}/${projectId}/${meetingId}/${filename}`,
    uploadSource: vi.fn(
      async ({ organizationId, projectId, meetingId, filename, buffer }) => {
        fileBytes = buffer;
        return {
          bucket: 'meeting-sources',
          path: `${organizationId}/${projectId}/${meetingId}/${filename}`,
        };
      },
    ),
    downloadSource: vi.fn(async () => fileBytes),
    createSignedDownloadUrl: vi.fn(
      async (path) => `https://signed.example.local/meeting-sources/${path}?token=abc`,
    ),
    deleteSource: vi.fn(async () => undefined),
  };

  const service = new MeetingService(repo, storage);
  return {
    service,
    repo,
    storage,
    setStoredBytes: (next: Uint8Array) => {
      fileBytes = next;
    },
    getMeetingSnapshot: () => storedMeeting,
    getSourceSnapshot: () => storedSources[0],
  };
}

describe('MeetingService', () => {
  it('creates meetings and ingests initial pasted transcript into completed state', async () => {
    const { service } = makeHarness({ meeting: null });

    const created = await service.createMeeting(
      { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
      PROJECT_1,
      {
        title: 'Sprint 1 Planning',
        platform: 'google_meet',
        duration: 60,
        participants: ['Maya Patel', 'Pratik Bhandari'],
        transcriptText:
          'Maya Patel: We need exportable audit history by Phase 2.\n\nPratik Bhandari: Confirmed and documented.',
      },
    );

    expect(created.processingStatus).toBe('completed');
    expect(created.transcriptText).toContain('Maya Patel:');
    expect(created.parsedSegments?.length).toBeGreaterThanOrEqual(1);
    expect(created.transcriptMetadata?.speakers).toContain('Maya Patel');
  });

  it('enforces project write & delete authorization and blocks cross-org access', async () => {
    const { service } = makeHarness({ projectRole: 'editor' });

    // Org viewer cannot create or update
    await expect(
      service.createMeeting(
        { userId: USER_MEMBER, organizationId: ORG_A, organizationRole: 'viewer' },
        PROJECT_1,
        { title: 'Blocked Meeting' },
      ),
    ).rejects.toMatchObject({ statusCode: 403 });

    // Project editor cannot delete (admin/lead only)
    await expect(
      service.deleteMeeting(
        { userId: USER_MEMBER, organizationId: ORG_A, organizationRole: 'member' },
        MEETING_1,
      ),
    ).rejects.toMatchObject({ statusCode: 403 });

    // Cross-org access gets 404
    await expect(
      service.getMeeting(
        { userId: USER_OWNER, organizationId: ORG_B, organizationRole: 'owner' },
        MEETING_1,
      ),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('uploads transcript files to private storage and populates normalized transcript', async () => {
    const { service, storage } = makeHarness();
    const vtt = [
      'WEBVTT',
      '',
      '1',
      '00:00:05.000 --> 00:00:10.000',
      '<v Client Lead>Please preserve timestamp attribution on all client decisions.</v>',
    ].join('\n');

    const { meeting, source } = await service.ingestUploadedSource(
      { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
      MEETING_1,
      {
        filename: 'alignment.vtt',
        mimeType: 'text/vtt',
        size: Buffer.byteLength(vtt),
        buffer: Buffer.from(vtt, 'utf8'),
      },
    );

    expect(storage.uploadSource).toHaveBeenCalledTimes(1);
    expect(source.processingStatus).toBe('completed');
    expect(meeting.processingStatus).toBe('completed');
    expect(meeting.originalFilePath).toBe(
      `${ORG_A}/${PROJECT_1}/${MEETING_1}/alignment.vtt`,
    );
    expect(meeting.transcriptText).toContain('Please preserve timestamp attribution');
  });

  it('stages audio uploads as pending without fabricating transcripts', async () => {
    const { service } = makeHarness();
    const audioBytes = new Uint8Array([0x49, 0x44, 0x33, 0x03, 0x00]); // ID3 header

    const { meeting, source } = await service.ingestUploadedSource(
      { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
      MEETING_1,
      {
        filename: 'call-recording.mp3',
        mimeType: 'audio/mpeg',
        size: audioBytes.byteLength,
        buffer: audioBytes,
      },
    );

    expect(source.sourceType).toBe('audio_upload');
    expect(source.processingStatus).toBe('pending');
    expect(meeting.processingStatus).toBe('pending');
    expect(meeting.transcriptText).toBeNull();
  });

  it('marks failed extractions as failed (never completed) and recovers cleanly on retry', async () => {
    const harness = makeHarness();
    const brokenVtt = 'WEBVTT\n\nNOTE Missing cues entirely';

    await expect(
      harness.service.ingestUploadedSource(
        { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
        MEETING_1,
        {
          filename: 'broken.vtt',
          mimeType: 'text/vtt',
          size: Buffer.byteLength(brokenVtt),
          buffer: Buffer.from(brokenVtt, 'utf8'),
        },
      ),
    ).rejects.toMatchObject({ statusCode: 422, code: 'EXTRACTION_FAILED' });

    expect(harness.getMeetingSnapshot()?.processingStatus).toBe('failed');
    expect(harness.getMeetingSnapshot()?.processingError).toBeTruthy();
    expect(harness.getSourceSnapshot()?.processingStatus).toBe('failed');

    // Simulate corrected stored source and run retry recovery
    const repairedVtt = [
      'WEBVTT',
      '',
      '1',
      '00:00:01.000 --> 00:00:04.000',
      '<v Maya>Retry recovery extracted this line cleanly.</v>',
    ].join('\n');
    harness.setStoredBytes(Buffer.from(repairedVtt, 'utf8'));

    const retried = await harness.service.retrySourceProcessing(
      { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
      MEETING_1,
      SOURCE_1,
    );

    expect(retried.meeting.processingStatus).toBe('completed');
    expect(retried.meeting.processingError).toBeNull();
    expect(retried.meeting.transcriptText).toContain('Retry recovery extracted');
  });

  it('issues scoped signed download URLs and blocks cross-tenant paths', async () => {
    const validSource: MeetingSource = {
      id: SOURCE_1,
      projectId: PROJECT_1,
      organizationId: ORG_A,
      meetingId: MEETING_1,
      sourceType: 'uploaded_transcript',
      label: 'notes.txt',
      storageBucket: 'meeting-sources',
      storagePath: `${ORG_A}/${PROJECT_1}/${MEETING_1}/notes.txt`,
      originalFilename: 'notes.txt',
      mimeType: 'text/plain',
      fileSizeBytes: 120,
      processingStatus: 'completed',
      processingError: null,
      extractedText: 'Sample',
      metadata: {},
      createdBy: USER_OWNER,
      createdAt: '2026-12-06T10:00:00.000Z',
      updatedAt: '2026-12-06T10:00:00.000Z',
    };

    const { service } = makeHarness({ sources: [validSource] });

    const download = await service.getAuthorizedSourceDownloadUrl(
      { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
      MEETING_1,
      SOURCE_1,
    );
    expect(download.signedUrl).toContain('meeting-sources');
    expect(download.expiresInSeconds).toBe(120);

    // Tampered cross-org storage path must be blocked
    const tamperedSource: MeetingSource = {
      ...validSource,
      storagePath: `${ORG_B}/${PROJECT_1}/${MEETING_1}/secret.txt`,
    };
    const tamperedHarness = makeHarness({ sources: [tamperedSource] });
    await expect(
      tamperedHarness.service.getAuthorizedSourceDownloadUrl(
        { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
        MEETING_1,
        SOURCE_1,
      ),
    ).rejects.toBeInstanceOf(MeetingAuthorizationError);
  });

  it('cleans up private storage objects when an authorized user deletes a meeting', async () => {
    const source: MeetingSource = {
      id: SOURCE_1,
      projectId: PROJECT_1,
      organizationId: ORG_A,
      meetingId: MEETING_1,
      sourceType: 'uploaded_transcript',
      label: 'kickoff.txt',
      storageBucket: 'meeting-sources',
      storagePath: `${ORG_A}/${PROJECT_1}/${MEETING_1}/kickoff.txt`,
      originalFilename: 'kickoff.txt',
      mimeType: 'text/plain',
      fileSizeBytes: 120,
      processingStatus: 'completed',
      processingError: null,
      extractedText: 'Sample',
      metadata: {},
      createdBy: USER_OWNER,
      createdAt: '2026-12-06T10:00:00.000Z',
      updatedAt: '2026-12-06T10:00:00.000Z',
    };
    const { service, storage } = makeHarness({ sources: [source] });

    const res = await service.deleteMeeting(
      { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
      MEETING_1,
    );
    expect(res).toEqual({ mode: 'deleted' });
    expect(storage.deleteSource).toHaveBeenCalledWith(source.storagePath);
  });
});
