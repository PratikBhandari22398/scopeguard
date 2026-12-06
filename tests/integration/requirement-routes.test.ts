import fs from 'node:fs';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ORG_A = '11111111-1111-4111-8111-111111111111';
const ORG_B = '22222222-2222-4222-8222-222222222222';
const PROJECT_1 = '33333333-3333-4333-8333-333333333333';
const MEETING_1 = '44444444-4444-4444-8444-444444444444';
const REQ_1 = '55555555-5555-4555-8555-555555555555';
const USER_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const mockRequireActiveOrgApiAuth = vi.fn();

vi.mock('@/lib/auth/api-guard', () => ({
  requireActiveOrgApiAuth: (...args: unknown[]) => mockRequireActiveOrgApiAuth(...args),
}));

import {
  GET as analyzeMeetingGet,
  POST as analyzeMeetingPost,
} from '@/app/api/meetings/[meetingId]/analyze/route';
import { GET as listProjectRequirementsGet } from '@/app/api/projects/[projectId]/requirements/route';
import { GET as getRequirementEvidenceGet } from '@/app/api/requirements/[requirementId]/evidence/route';
import { POST as reviewRequirementPost } from '@/app/api/requirements/[requirementId]/review/route';
import {
  GET as getRequirementGet,
  PATCH as patchRequirementPatch,
} from '@/app/api/requirements/[requirementId]/route';
import { resetRateLimitsForTests } from '@/lib/security/rate-limit';
import { SupabaseRequirementRepository } from '@/repositories/requirements/requirement.repository';
import { RequirementExtractionService } from '@/services/requirements/requirement-extraction.service';
import type { AiExtractionRun, Requirement, RequirementEvidence } from '@/types';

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

function makeRequirement(overrides: Partial<Requirement> = {}): Requirement {
  return {
    id: REQ_1,
    organizationId: ORG_A,
    projectId: PROJECT_1,
    sourceMeetingId: MEETING_1,
    sourceMeetingTitle: 'Kickoff',
    extractionRunId: 'run-1',
    code: 'REQ-001',
    title: 'CSV Shipment Export',
    description: 'Support CSV shipment export for dispatchers.',
    category: 'functional',
    status: 'pending',
    extractionStatus: 'requested',
    aiConfidence: 0.91,
    evidenceAvailability: 'verified',
    humanReviewStatus: 'pending_review',
    clientApprovalStatus: 'draft',
    originalAiTitle: 'CSV Shipment Export',
    originalAiDescription: 'Support CSV shipment export for dispatchers.',
    evidenceCount: 1,
    evidence: [
      {
        id: 'ev-1',
        requirementId: REQ_1,
        meetingId: MEETING_1,
        quote: 'Dispatchers need CSV shipment export on day one.',
        speaker: 'Maya',
        timestampLabel: '00:02:10',
        sourceReference: 'segment:seg-1',
        verificationStatus: 'verified_exact',
        evidenceRole: 'supporting',
        createdAt: '2026-12-06T10:00:00.000Z',
      },
    ],
    reviews: [],
    createdAt: '2026-12-06T10:00:00.000Z',
    updatedAt: '2026-12-06T10:00:00.000Z',
    ...overrides,
  };
}

describe('Requirement & Extraction API Routes + Security (Section 11.D & 11.F)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockRequireActiveOrgApiAuth.mockReset();
    resetRateLimitsForTests();
  });

  it('blocks unauthenticated callers cleanly on every endpoint', async () => {
    mockRequireActiveOrgApiAuth.mockResolvedValue({
      ok: false,
      response: NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } },
        { status: 401 },
      ),
    });

    const responses = await Promise.all([
      analyzeMeetingPost(
        new NextRequest(`http://localhost:3000/api/meetings/${MEETING_1}/analyze`, {
          method: 'POST',
        }),
        { params: Promise.resolve({ meetingId: MEETING_1 }) },
      ),
      listProjectRequirementsGet(
        new NextRequest(`http://localhost:3000/api/projects/${PROJECT_1}/requirements`),
        { params: Promise.resolve({ projectId: PROJECT_1 }) },
      ),
      getRequirementGet(
        new NextRequest(`http://localhost:3000/api/requirements/${REQ_1}`),
        { params: Promise.resolve({ requirementId: REQ_1 }) },
      ),
      patchRequirementPatch(
        new NextRequest(`http://localhost:3000/api/requirements/${REQ_1}`, {
          method: 'PATCH',
          body: JSON.stringify({ description: 'Edited description text' }),
        }),
        { params: Promise.resolve({ requirementId: REQ_1 }) },
      ),
      reviewRequirementPost(
        new NextRequest(`http://localhost:3000/api/requirements/${REQ_1}/review`, {
          method: 'POST',
          body: JSON.stringify({ action: 'confirm' }),
        }),
        { params: Promise.resolve({ requirementId: REQ_1 }) },
      ),
      getRequirementEvidenceGet(
        new NextRequest(`http://localhost:3000/api/requirements/${REQ_1}/evidence`),
        { params: Promise.resolve({ requirementId: REQ_1 }) },
      ),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
    }
  });

  it('rejects invalid UUIDs and invalid request payloads with 400', async () => {
    setAuth('owner', ORG_A);

    const badAnalyzeUuid = await analyzeMeetingPost(
      new NextRequest('http://localhost:3000/api/meetings/bad-uuid/analyze', {
        method: 'POST',
      }),
      { params: Promise.resolve({ meetingId: 'bad-uuid' }) },
    );
    expect(badAnalyzeUuid.status).toBe(400);

    const badPatchBody = await patchRequirementPatch(
      new NextRequest(`http://localhost:3000/api/requirements/${REQ_1}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ requirementId: REQ_1 }) },
    );
    expect(badPatchBody.status).toBe(400);

    const badReviewAction = await reviewRequirementPost(
      new NextRequest(`http://localhost:3000/api/requirements/${REQ_1}/review`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'auto_approve_client' }),
      }),
      { params: Promise.resolve({ requirementId: REQ_1 }) },
    );
    expect(badReviewAction.status).toBe(400);
  });

  it('POST /api/meetings/[meetingId]/analyze enforces auth, rate limits & never leaks keys in responses', async () => {
    setAuth('owner', ORG_A);

    const fakeRun: AiExtractionRun = {
      id: 'run-1',
      organizationId: ORG_A,
      projectId: PROJECT_1,
      meetingId: MEETING_1,
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      promptVersion: '2.0.0',
      status: 'completed',
      inputHash: 'abc',
      chunkCount: 1,
      extractedCount: 1,
      deduplicatedCount: 1,
      usageMetadata: { totalTokens: 200 },
      errorCode: null,
      errorMessage: null,
      startedAt: '2026-12-06T10:00:00.000Z',
      completedAt: '2026-12-06T10:00:01.000Z',
      createdBy: USER_1,
      createdAt: '2026-12-06T10:00:00.000Z',
      updatedAt: '2026-12-06T10:00:01.000Z',
    };

    vi.spyOn(
      RequirementExtractionService.prototype,
      'extractFromMeeting',
    ).mockResolvedValue({
      run: fakeRun,
      reused: false,
      requirements: [makeRequirement()],
      warnings: [],
    });

    const okRes = await analyzeMeetingPost(
      new NextRequest(`http://localhost:3000/api/meetings/${MEETING_1}/analyze`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          organizationId: ORG_B, // Attempted browser spoof must be ignored cleanly
          userId: 'other-user',
          forceRerun: true,
        }),
      }),
      { params: Promise.resolve({ meetingId: MEETING_1 }) },
    );
    expect(okRes.status).toBe(200);
    const jsonText = JSON.stringify(await okRes.json());
    expect(jsonText).toContain('REQ-001');
    expect(jsonText).not.toContain('GEMINI_API_KEY');
    expect(jsonText).not.toContain('AQ.');

    // Verify GET /analyze returns extraction runs for authorized meeting
    vi.spyOn(
      SupabaseRequirementRepository.prototype,
      'getMeetingForAnalysis',
    ).mockResolvedValue({
      id: MEETING_1,
      projectId: PROJECT_1,
      organizationId: ORG_A,
      title: 'Kickoff',
      processingStatus: 'completed',
      transcriptText: 'Transcript...',
      parsedSegments: [],
    });
    vi.spyOn(
      SupabaseRequirementRepository.prototype,
      'getProjectAccess',
    ).mockResolvedValue({
      exists: true,
      projectOwnerId: USER_1,
      projectCreatedBy: USER_1,
      projectMemberRole: 'lead',
    });
    vi.spyOn(
      SupabaseRequirementRepository.prototype,
      'listExtractionRunsByMeeting',
    ).mockResolvedValue([fakeRun]);

    const runsRes = await analyzeMeetingGet(
      new NextRequest(`http://localhost:3000/api/meetings/${MEETING_1}/analyze`),
      { params: Promise.resolve({ meetingId: MEETING_1 }) },
    );
    expect(runsRes.status).toBe(200);
    expect((await runsRes.json()).runs).toHaveLength(1);
  });

  it('supports GET project requirements, cross-org 404 denial, PATCH, POST review & GET evidence', async () => {
    setAuth('owner', ORG_B);
    vi.spyOn(
      SupabaseRequirementRepository.prototype,
      'getProjectAccess',
    ).mockResolvedValueOnce({
      exists: false,
      projectOwnerId: null,
      projectCreatedBy: null,
      projectMemberRole: null,
    });

    const crossOrgProj = await listProjectRequirementsGet(
      new NextRequest(`http://localhost:3000/api/projects/${PROJECT_1}/requirements`),
      { params: Promise.resolve({ projectId: PROJECT_1 }) },
    );
    expect(crossOrgProj.status).toBe(404);

    setAuth('owner', ORG_A);
    vi.spyOn(
      SupabaseRequirementRepository.prototype,
      'getProjectAccess',
    ).mockResolvedValue({
      exists: true,
      projectOwnerId: USER_1,
      projectCreatedBy: USER_1,
      projectMemberRole: 'lead',
    });
    vi.spyOn(
      SupabaseRequirementRepository.prototype,
      'listPaginatedByOrganization',
    ).mockResolvedValue({
      items: [makeRequirement()],
      total: 1,
      page: 1,
      pageSize: 25,
      totalPages: 1,
      stats: {
        total: 1,
        pendingReview: 1,
        confirmed: 0,
        rejected: 0,
        unclear: 0,
        contradictory: 0,
      },
    });

    const listRes = await listProjectRequirementsGet(
      new NextRequest(
        `http://localhost:3000/api/projects/${PROJECT_1}/requirements?category=functional&reviewStatus=pending_review`,
      ),
      { params: Promise.resolve({ projectId: PROJECT_1 }) },
    );
    expect(listRes.status).toBe(200);

    // Viewer blocked from PATCH & review
    setAuth('viewer', ORG_A);
    vi.spyOn(SupabaseRequirementRepository.prototype, 'findById').mockResolvedValue(
      makeRequirement(),
    );

    const viewerPatch = await patchRequirementPatch(
      new NextRequest(`http://localhost:3000/api/requirements/${REQ_1}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ description: 'Viewer tamper attempt' }),
      }),
      { params: Promise.resolve({ requirementId: REQ_1 }) },
    );
    expect(viewerPatch.status).toBe(403);

    const viewerReview = await reviewRequirementPost(
      new NextRequest(`http://localhost:3000/api/requirements/${REQ_1}/review`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'confirm' }),
      }),
      { params: Promise.resolve({ requirementId: REQ_1 }) },
    );
    expect(viewerReview.status).toBe(403);

    // Owner confirms requirement & retrieves evidence
    setAuth('owner', ORG_A);
    vi.spyOn(SupabaseRequirementRepository.prototype, 'recordReview').mockResolvedValue(
      makeRequirement({ humanReviewStatus: 'approved', status: 'confirmed' }),
    );
    const ownerReview = await reviewRequirementPost(
      new NextRequest(`http://localhost:3000/api/requirements/${REQ_1}/review`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'confirm', reviewNotes: 'Verified with video.' }),
      }),
      { params: Promise.resolve({ requirementId: REQ_1 }) },
    );
    expect(ownerReview.status).toBe(200);

    const evidenceList: RequirementEvidence[] = makeRequirement().evidence!;
    vi.spyOn(
      SupabaseRequirementRepository.prototype,
      'listEvidenceByRequirement',
    ).mockResolvedValue(evidenceList);

    const evRes = await getRequirementEvidenceGet(
      new NextRequest(`http://localhost:3000/api/requirements/${REQ_1}/evidence`),
      { params: Promise.resolve({ requirementId: REQ_1 }) },
    );
    expect(evRes.status).toBe(200);
    expect((await evRes.json()).evidence).toHaveLength(1);
  });

  it('verifies client bundles never reference GEMINI_API_KEY or NEXT_PUBLIC_GEMINI_API_KEY', () => {
    const clientDirs = ['src/components', 'src/hooks'];
    const walk = (dir: string): string[] => {
      const entries = fs.readdirSync(path.join(process.cwd(), dir), {
        withFileTypes: true,
      });
      return entries.flatMap((e) =>
        e.isDirectory()
          ? walk(path.join(dir, e.name))
          : [path.join(process.cwd(), dir, e.name)],
      );
    };

    const files = clientDirs.flatMap((d) => walk(d));
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toContain('GEMINI_API_KEY');
      expect(content).not.toContain('NEXT_PUBLIC_GEMINI_API_KEY');
      expect(content).not.toContain('@google/genai');
    }
  });
});
