import { NextRequest, NextResponse } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ORG_A = '11111111-1111-4111-8111-111111111111';
const ORG_B = '22222222-2222-4222-8222-222222222222';
const PROJECT_1 = '33333333-3333-4333-8333-333333333333';
const MEETING_1 = '44444444-4444-4444-8444-444444444444';
const SOURCE_1 = '55555555-5555-4555-8555-555555555555';
const USER_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const mockRequireActiveOrgApiAuth = vi.fn();
const mockCreateSupabaseServerClient = vi.fn();

vi.mock('@/lib/auth/api-guard', () => ({
  requireActiveOrgApiAuth: (...args: unknown[]) => mockRequireActiveOrgApiAuth(...args),
}));

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: (...args: unknown[]) =>
    mockCreateSupabaseServerClient(...args),
}));

import {
  GET as listMeetingsGet,
  POST as createMeetingPost,
} from '@/app/api/projects/[projectId]/meetings/route';
import {
  DELETE as deleteMeetingDelete,
  GET as getMeetingGet,
  PATCH as patchMeetingPatch,
} from '@/app/api/meetings/[meetingId]/route';
import {
  GET as getTranscriptGet,
  POST as postTranscriptPost,
} from '@/app/api/meetings/[meetingId]/transcript/route';
import {
  GET as getSourcesGet,
  POST as postSourcesPost,
} from '@/app/api/meetings/[meetingId]/sources/route';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { FileStorageService } from '@/services/meetings/file-storage.service';
import type { Meeting, MeetingSource } from '@/types';

function setAuth(role: 'owner' | 'admin' | 'member' | 'viewer' = 'owner', orgId = ORG_A) {
  mockRequireActiveOrgApiAuth.mockResolvedValue({
    ok: true,
    user: { id: USER_1, email: 'pratik@example.com' },
    activeOrganization: {
      organizationId: orgId,
      organizationName: 'ScopeGuard Studio',
      organizationSlug: 'scopeguard-studio',
      role,
    },
  });
}

function makeMeeting(overrides: Partial<Meeting> = {}): Meeting {
  return {
    id: MEETING_1,
    projectId: PROJECT_1,
    organizationId: ORG_A,
    sourceId: SOURCE_1,
    sourceType: 'manual_transcript',
    title: 'Client Scope Discovery',
    heldAt: '2026-12-06T12:00:00.000Z',
    meetingDate: '2026-12-06T12:00:00.000Z',
    duration: 45,
    platform: 'zoom',
    description: 'Baseline requirements review',
    status: 'completed',
    processingStatus: 'completed',
    processingError: null,
    transcriptStoragePath: `${ORG_A}/${PROJECT_1}/${MEETING_1}/notes.txt`,
    originalFilePath: `${ORG_A}/${PROJECT_1}/${MEETING_1}/notes.txt`,
    transcriptPreview: 'Client confirmed baseline deliverables.',
    transcriptText: 'Maya: Client confirmed baseline deliverables.',
    parsedSegments: [
      {
        id: 'seg-1',
        index: 1,
        speaker: 'Maya',
        timestampStart: null,
        timestampEnd: null,
        text: 'Client confirmed baseline deliverables.',
      },
    ],
    transcriptMetadata: {
      format: 'txt',
      wordCount: 5,
      lineCount: 1,
      segmentCount: 1,
      speakers: ['Maya'],
      hasTimestamps: false,
      hasSpeakers: true,
    },
    summary: null,
    participants: ['Maya', 'Pratik'],
    createdBy: USER_1,
    createdAt: '2026-12-06T12:00:00.000Z',
    updatedAt: '2026-12-06T12:00:00.000Z',
    sources: [
      {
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
        fileSizeBytes: 42,
        processingStatus: 'completed',
        processingError: null,
        extractedText: 'Maya: Client confirmed baseline deliverables.',
        metadata: {},
        createdBy: USER_1,
        createdAt: '2026-12-06T12:00:00.000Z',
        updatedAt: '2026-12-06T12:00:00.000Z',
      },
    ],
    ...overrides,
  };
}

describe('Meeting & Transcript API Routes + Repository Tenant Isolation', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockRequireActiveOrgApiAuth.mockReset();
    mockCreateSupabaseServerClient.mockReset();
  });

  it('rejects unauthenticated requests on meeting endpoints', async () => {
    mockRequireActiveOrgApiAuth.mockResolvedValue({
      ok: false,
      response: NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } },
        { status: 401 },
      ),
    });

    const res = await listMeetingsGet(
      new NextRequest(`http://localhost:3000/api/projects/${PROJECT_1}/meetings`),
      { params: Promise.resolve({ projectId: PROJECT_1 }) },
    );
    expect(res.status).toBe(401);
  });

  it('lists and creates project meetings and validates parameters', async () => {
    setAuth('owner', ORG_A);

    const badParam = await listMeetingsGet(
      new NextRequest('http://localhost:3000/api/projects/invalid/meetings'),
      { params: Promise.resolve({ projectId: 'invalid' }) },
    );
    expect(badParam.status).toBe(400);

    vi.spyOn(SupabaseMeetingRepository.prototype, 'getProjectAccess').mockResolvedValue({
      exists: true,
      projectOwnerId: USER_1,
      projectCreatedBy: USER_1,
      projectMemberRole: 'lead',
    });
    const listSpy = vi
      .spyOn(SupabaseMeetingRepository.prototype, 'listByProject')
      .mockResolvedValue({
        items: [makeMeeting()],
        total: 1,
        page: 1,
        pageSize: 10,
        totalPages: 1,
      });

    const listRes = await listMeetingsGet(
      new NextRequest(
        `http://localhost:3000/api/projects/${PROJECT_1}/meetings?search=Scope&sort=oldest&processingStatus=completed`,
      ),
      { params: Promise.resolve({ projectId: PROJECT_1 }) },
    );
    expect(listRes.status).toBe(200);
    expect(listSpy).toHaveBeenCalledWith(
      ORG_A,
      PROJECT_1,
      expect.objectContaining({
        search: 'Scope',
        sort: 'oldest',
        processingStatus: 'completed',
      }),
    );

    const created = makeMeeting({ processingStatus: 'pending', status: 'pending' });
    vi.spyOn(SupabaseMeetingRepository.prototype, 'create').mockResolvedValue(created);

    const createRes = await createMeetingPost(
      new NextRequest(`http://localhost:3000/api/projects/${PROJECT_1}/meetings`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          title: 'Client Scope Discovery',
          platform: 'zoom',
          duration: 45,
          participants: ['Maya', 'Pratik'],
        }),
      }),
      { params: Promise.resolve({ projectId: PROJECT_1 }) },
    );
    expect(createRes.status).toBe(201);
  });

  it('enforces cross-org 404 isolation and supports GET, PATCH, DELETE on /api/meetings/[meetingId]', async () => {
    setAuth('owner', ORG_B);
    vi.spyOn(SupabaseMeetingRepository.prototype, 'findById').mockResolvedValue(null);

    const crossOrgRes = await getMeetingGet(
      new NextRequest(`http://localhost:3000/api/meetings/${MEETING_1}`),
      { params: Promise.resolve({ meetingId: MEETING_1 }) },
    );
    expect(crossOrgRes.status).toBe(404);

    setAuth('owner', ORG_A);
    vi.spyOn(SupabaseMeetingRepository.prototype, 'findById').mockResolvedValue(
      makeMeeting(),
    );
    vi.spyOn(SupabaseMeetingRepository.prototype, 'getProjectAccess').mockResolvedValue({
      exists: true,
      projectOwnerId: USER_1,
      projectCreatedBy: USER_1,
      projectMemberRole: 'lead',
    });
    vi.spyOn(SupabaseMeetingRepository.prototype, 'update').mockResolvedValue(
      makeMeeting({ title: 'Updated Scope Sync', duration: 30 }),
    );

    const patchRes = await patchMeetingPatch(
      new NextRequest(`http://localhost:3000/api/meetings/${MEETING_1}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'Updated Scope Sync', duration: 30 }),
      }),
      { params: Promise.resolve({ meetingId: MEETING_1 }) },
    );
    expect(patchRes.status).toBe(200);
    expect((await patchRes.json()).meeting.title).toBe('Updated Scope Sync');

    vi.spyOn(SupabaseMeetingRepository.prototype, 'deleteMeeting').mockResolvedValue({
      deletedStoragePaths: [`${ORG_A}/${PROJECT_1}/${MEETING_1}/notes.txt`],
    });
    const deleteStorageSpy = vi
      .spyOn(FileStorageService.prototype, 'deleteSource')
      .mockResolvedValue(undefined);

    const delRes = await deleteMeetingDelete(
      new NextRequest(`http://localhost:3000/api/meetings/${MEETING_1}`, {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ meetingId: MEETING_1 }) },
    );
    expect(delRes.status).toBe(200);
    expect(deleteStorageSpy).toHaveBeenCalledTimes(1);
  });

  it('retrieves and pastes transcripts via /api/meetings/[meetingId]/transcript', async () => {
    setAuth('owner', ORG_A);
    const baseMeeting = makeMeeting();
    vi.spyOn(SupabaseMeetingRepository.prototype, 'findById').mockResolvedValue(
      baseMeeting,
    );
    vi.spyOn(SupabaseMeetingRepository.prototype, 'getProjectAccess').mockResolvedValue({
      exists: true,
      projectOwnerId: USER_1,
      projectCreatedBy: USER_1,
      projectMemberRole: 'lead',
    });

    const getRes = await getTranscriptGet(
      new NextRequest(`http://localhost:3000/api/meetings/${MEETING_1}/transcript`),
      { params: Promise.resolve({ meetingId: MEETING_1 }) },
    );
    expect(getRes.status).toBe(200);
    expect((await getRes.json()).transcript.transcriptText).toContain(
      'Client confirmed baseline deliverables.',
    );

    const firstSource = baseMeeting.sources![0]!;
    vi.spyOn(SupabaseMeetingRepository.prototype, 'createSource').mockResolvedValue(
      firstSource,
    );
    vi.spyOn(SupabaseMeetingRepository.prototype, 'updateSource').mockResolvedValue(
      firstSource,
    );
    vi.spyOn(SupabaseMeetingRepository.prototype, 'update').mockResolvedValue(
      makeMeeting({
        transcriptText: '[00:00:12] Maya: Confirmed deliverable scope timeline.',
      }),
    );

    const pasteRes = await postTranscriptPost(
      new NextRequest(`http://localhost:3000/api/meetings/${MEETING_1}/transcript`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          action: 'paste',
          transcriptText:
            '[00:00:12] Maya: Confirmed deliverable scope timeline with stakeholders.',
        }),
      }),
      { params: Promise.resolve({ meetingId: MEETING_1 }) },
    );
    expect(pasteRes.status).toBe(200);
  });

  it('handles source file uploads, rejects bad extensions, and generates signed download URLs', async () => {
    setAuth('owner', ORG_A);
    const baseMeeting = makeMeeting();
    vi.spyOn(SupabaseMeetingRepository.prototype, 'findById').mockResolvedValue(
      baseMeeting,
    );
    vi.spyOn(SupabaseMeetingRepository.prototype, 'getProjectAccess').mockResolvedValue({
      exists: true,
      projectOwnerId: USER_1,
      projectCreatedBy: USER_1,
      projectMemberRole: 'lead',
    });

    // 1. Reject unsupported executable upload cleanly
    const badForm = new FormData();
    badForm.append(
      'file',
      new File(['binary'], 'malware.exe', { type: 'application/octet-stream' }),
    );
    const badUploadRes = await postSourcesPost(
      new NextRequest(`http://localhost:3000/api/meetings/${MEETING_1}/sources`, {
        method: 'POST',
        body: badForm,
      }),
      { params: Promise.resolve({ meetingId: MEETING_1 }) },
    );
    expect(badUploadRes.status).toBe(400);

    // 2. Valid TXT upload -> 201 Created
    const uploadedPath = `${ORG_A}/${PROJECT_1}/${MEETING_1}/meeting.txt`;
    vi.spyOn(FileStorageService.prototype, 'uploadSource').mockResolvedValue({
      bucket: 'meeting-sources',
      path: uploadedPath,
    });
    const sourceRow: MeetingSource = {
      ...baseMeeting.sources![0]!,
      storagePath: uploadedPath,
    };
    vi.spyOn(SupabaseMeetingRepository.prototype, 'createSource').mockResolvedValue(
      sourceRow,
    );
    vi.spyOn(SupabaseMeetingRepository.prototype, 'updateSource').mockResolvedValue(
      sourceRow,
    );
    vi.spyOn(SupabaseMeetingRepository.prototype, 'update').mockResolvedValue(
      makeMeeting({ originalFilePath: uploadedPath }),
    );

    const goodForm = new FormData();
    goodForm.append(
      'file',
      new File(
        ['Maya: Client approved the authentication scope baseline.'],
        'meeting.txt',
        { type: 'text/plain' },
      ),
    );
    const goodUploadRes = await postSourcesPost(
      new NextRequest(`http://localhost:3000/api/meetings/${MEETING_1}/sources`, {
        method: 'POST',
        body: goodForm,
      }),
      { params: Promise.resolve({ meetingId: MEETING_1 }) },
    );
    expect(goodUploadRes.status).toBe(201);

    // 3. Authorized signed download URL retrieval
    vi.spyOn(SupabaseMeetingRepository.prototype, 'findSourceById').mockResolvedValue(
      sourceRow,
    );
    vi.spyOn(FileStorageService.prototype, 'createSignedDownloadUrl').mockResolvedValue(
      'https://signed.example.local/temp-url',
    );

    const downloadRes = await getSourcesGet(
      new NextRequest(
        `http://localhost:3000/api/meetings/${MEETING_1}/sources?sourceId=${SOURCE_1}`,
      ),
      { params: Promise.resolve({ meetingId: MEETING_1 }) },
    );
    expect(downloadRes.status).toBe(200);
    expect((await downloadRes.json()).signedUrl).toBe(
      'https://signed.example.local/temp-url',
    );
  });

  it('scopes SupabaseMeetingRepository queries strictly by organization_id and deleted_at IS NULL', async () => {
    const eqCalls: Array<[string, unknown]> = [];
    const isCalls: Array<[string, unknown]> = [];

    const builder = {
      select: vi.fn(() => builder),
      eq: vi.fn((col: string, val: unknown) => {
        eqCalls.push([col, val]);
        return builder;
      }),
      is: vi.fn((col: string, val: unknown) => {
        isCalls.push([col, val]);
        return builder;
      }),
      gte: vi.fn(() => builder),
      lte: vi.fn(() => builder),
      or: vi.fn(() => builder),
      order: vi.fn(() => builder),
      range: vi.fn(async () => ({ data: [], count: 0, error: null })),
      maybeSingle: vi.fn(async () => ({ data: null, error: null })),
    };

    mockCreateSupabaseServerClient.mockResolvedValue({
      from: vi.fn(() => builder),
    });

    const repo = new SupabaseMeetingRepository();
    await repo.listByProject(ORG_A, PROJECT_1, { page: 1, pageSize: 10 });
    await repo.findById(ORG_B, MEETING_1);

    expect(eqCalls).toContainEqual(['organization_id', ORG_A]);
    expect(eqCalls).toContainEqual(['project_id', PROJECT_1]);
    expect(eqCalls).toContainEqual(['organization_id', ORG_B]);
    expect(eqCalls).toContainEqual(['id', MEETING_1]);
    expect(isCalls).toContainEqual(['deleted_at', null]);
  });
});
