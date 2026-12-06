import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockCreateSupabaseServerClient = vi.fn();
vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: (...args: unknown[]) =>
    mockCreateSupabaseServerClient(...args),
}));

import { SupabaseRequirementRepository } from '@/repositories/requirements/requirement.repository';
import type { StructuredRequirementProvider } from '@/lib/ai';
import { RequirementExtractionService } from '@/services/requirements/requirement-extraction.service';
import {
  RequirementAuthorizationError,
  RequirementService,
} from '@/services/requirements/requirement.service';

const ORG_A = '11111111-1111-4111-8111-111111111111';
const ORG_B = '22222222-2222-4222-8222-222222222222';
const PROJECT_1 = '33333333-3333-4333-8333-333333333333';
const MEETING_1 = '44444444-4444-4444-8444-444444444444';
const REQ_1 = '55555555-5555-4555-8555-555555555555';
const USER_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

describe('Requirement Repository, Persistence, Workflow & Schema Invariants (Section 11.C)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockCreateSupabaseServerClient.mockReset();
  });

  it('persists requirements, evidence, extraction runs, updates, review audit history, and tenant filters', async () => {
    const insertedTables: Array<{ table: string; payload: unknown }> = [];
    const updatedTables: Array<{ table: string; payload: unknown }> = [];
    const eqFilters: Array<[string, string, unknown]> = [];
    const isFilters: Array<[string, string, unknown]> = [];

    const reqRow = {
      id: REQ_1,
      organization_id: ORG_A,
      project_id: PROJECT_1,
      source_meeting_id: MEETING_1,
      extraction_run_id: 'run-1',
      code: 'REQ-001',
      title: 'Role Based Portal Access',
      description: 'Updated description text.',
      category: 'functional',
      status: 'pending',
      extraction_status: 'requested',
      ai_confidence: 0.92,
      evidence_availability: 'verified',
      human_review_status: 'pending_review',
      client_approval_status: 'draft',
      original_ai_title: 'Role Based Portal Access',
      original_ai_description: 'Original AI extracted text.',
      original_ai_payload: { sourceTitle: 'Role Based Portal Access' },
      dedupe_key: 'functional:role-based-portal-access',
      contradiction_summary: null,
      review_notes: null,
      reviewed_by: USER_1,
      reviewed_at: '2026-12-06T12:00:00.000Z',
      created_by: USER_1,
      deleted_at: null,
      created_at: '2026-12-06T10:00:00.000Z',
      updated_at: '2026-12-06T10:00:00.000Z',
    };

    const runRow = {
      id: 'run-1',
      organization_id: ORG_A,
      project_id: PROJECT_1,
      meeting_id: MEETING_1,
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      prompt_version: '2.0.0',
      status: 'completed',
      input_hash: 'hash-1',
      chunk_count: 1,
      extracted_count: 1,
      deduplicated_count: 1,
      usage_metadata: { totalTokens: 120 },
      error_code: null,
      error_message: null,
      started_at: '2026-12-06T10:00:00.000Z',
      completed_at: '2026-12-06T10:00:01.000Z',
      created_by: USER_1,
      created_at: '2026-12-06T10:00:00.000Z',
      updated_at: '2026-12-06T10:00:01.000Z',
    };

    mockCreateSupabaseServerClient.mockResolvedValue({
      from: (table: string) => {
        let mode: 'select' | 'insert' | 'update' = 'select';
        const builder: Record<string, unknown> = {
          select: vi.fn(() => builder),
          eq: vi.fn((col: string, val: unknown) => {
            eqFilters.push([table, col, val]);
            return builder;
          }),
          is: vi.fn((col: string, val: unknown) => {
            isFilters.push([table, col, val]);
            return builder;
          }),
          in: vi.fn(() => builder),
          or: vi.fn(() => builder),
          order: vi.fn(() => builder),
          limit: vi.fn(() => builder),
          range: vi.fn(async () => ({ data: [reqRow], count: 1, error: null })),
          insert: vi.fn((payload: unknown) => {
            mode = 'insert';
            insertedTables.push({ table, payload });
            return builder;
          }),
          update: vi.fn((payload: unknown) => {
            mode = 'update';
            updatedTables.push({ table, payload });
            return builder;
          }),
          single: vi.fn(async () => {
            if (table === 'ai_extraction_runs') return { data: runRow, error: null };
            return { data: reqRow, error: null };
          }),
          maybeSingle: vi.fn(async () => {
            if (table === 'projects') {
              return {
                data: { id: PROJECT_1, owner_user_id: USER_1, created_by: USER_1 },
                error: null,
              };
            }
            if (table === 'project_members') {
              return { data: { role: 'lead' }, error: null };
            }
            if (table === 'requirements') {
              return { data: reqRow, error: null };
            }
            return { data: null, error: null };
          }),
          then: (resolve: (val: unknown) => void) => {
            if (mode === 'insert' || mode === 'update') {
              resolve({ data: [], error: null });
              return;
            }
            if (table === 'requirements') {
              resolve({ data: [reqRow], error: null });
              return;
            }
            resolve({ data: [], error: null });
          },
        };
        return builder;
      },
    });

    const repo = new SupabaseRequirementRepository();

    // 1. Extraction run creation & update
    const run = await repo.createExtractionRun({
      organizationId: ORG_A,
      projectId: PROJECT_1,
      meetingId: MEETING_1,
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      promptVersion: '2.0.0',
      inputHash: 'hash-1',
      chunkCount: 1,
      createdBy: USER_1,
    });
    expect(run.id).toBe('run-1');

    // 2. Deduplication against existing requirement (merges new quotes instead of duplicating row)
    await repo.persistExtractedBatch({
      organizationId: ORG_A,
      projectId: PROJECT_1,
      meetingId: MEETING_1,
      extractionRunId: 'run-1',
      actorUserId: USER_1,
      items: [
        {
          dedupeKey: 'functional:role-based-portal-access',
          title: 'Role Based Portal Access',
          description: 'Support Dispatcher and Admin roles.',
          category: 'functional',
          extractionStatus: 'rejected', // Conflicting against existing 'requested' -> contradiction!
          status: 'contradictory',
          aiConfidence: 0.9,
          evidenceAvailability: 'verified',
          contradictionSummary: 'Client both requested and rejected role tier.',
          originalAiPayload: {},
          evidence: [
            {
              quote: 'Client explicitly requested Dispatcher access.',
              speaker: 'Maya',
              timestampLabel: '00:01:00',
              segmentId: 'seg-1',
              verificationStatus: 'verified_exact',
              evidenceRole: 'conflicting',
              chunkIndex: 0,
            },
          ],
        },
      ],
    });

    expect(
      updatedTables.some(
        (u) =>
          u.table === 'requirements' &&
          (u.payload as Record<string, unknown>).extraction_status === 'contradictory',
      ),
    ).toBe(true);
    expect(insertedTables.some((i) => i.table === 'requirement_evidence')).toBe(true);

    // 3. Description edit writes immutable audit log & never overwrites original_ai_description
    await repo.updateRequirement({
      organizationId: ORG_A,
      requirementId: REQ_1,
      actorUserId: USER_1,
      description: 'Human clarified requirement text.',
    });
    expect(
      insertedTables.some(
        (i) =>
          i.table === 'requirement_reviews' &&
          (i.payload as Record<string, unknown>).action === 'edit_description',
      ),
    ).toBe(true);
    expect(
      updatedTables.some(
        (u) =>
          u.table === 'requirements' &&
          'original_ai_description' in (u.payload as Record<string, unknown>),
      ),
    ).toBe(false);

    // 4. Human review confirm keeps clientApprovalStatus untouched and appends review history
    const service = new RequirementService(repo);
    const confirmed = await service.reviewRequirement(
      { userId: USER_1, organizationId: ORG_A, organizationRole: 'owner' },
      REQ_1,
      { action: 'confirm', reviewNotes: 'Verified against meeting recording.' },
    );
    expect(confirmed.clientApprovalStatus).toBe('draft');
    expect(
      insertedTables.some(
        (i) =>
          i.table === 'requirement_reviews' &&
          (i.payload as Record<string, unknown>).action === 'confirm',
      ),
    ).toBe(true);

    // 5. Organization isolation & soft-delete filters verified
    await repo.listPaginatedByOrganization(ORG_B, { projectId: PROJECT_1 });
    expect(eqFilters).toContainEqual(['requirements', 'organization_id', ORG_B]);
    expect(isFilters).toContainEqual(['requirements', 'deleted_at', null]);
  });

  it('enforces idempotency reuse on unchanged transcripts and viewer RBAC denial', async () => {
    process.env.GEMINI_API_KEY = 'fake-key';
    process.env.GEMINI_MODEL = 'gemini-2.5-flash';

    const existingRun = {
      id: 'run-cached',
      organizationId: ORG_A,
      projectId: PROJECT_1,
      meetingId: MEETING_1,
      provider: 'gemini',
      model: 'gemini-2.5-flash',
      promptVersion: '2.0.0',
      status: 'completed' as const,
      inputHash: 'cached',
      chunkCount: 1,
      extractedCount: 1,
      deduplicatedCount: 1,
      usageMetadata: {},
      errorCode: null,
      errorMessage: null,
      startedAt: '2026-12-06T10:00:00.000Z',
      completedAt: '2026-12-06T10:00:01.000Z',
      createdBy: USER_1,
      createdAt: '2026-12-06T10:00:00.000Z',
      updatedAt: '2026-12-06T10:00:01.000Z',
    };

    const providerCall = vi.fn();
    const repoMock = {
      getMeetingForAnalysis: vi.fn(async () => ({
        id: MEETING_1,
        projectId: PROJECT_1,
        organizationId: ORG_A,
        title: 'Meeting',
        processingStatus: 'completed',
        transcriptText: 'Long enough valid transcript text for requirement extraction.',
        parsedSegments: [],
      })),
      getProjectAccess: vi.fn(async () => ({
        exists: true,
        projectOwnerId: USER_1,
        projectCreatedBy: USER_1,
        projectMemberRole: 'viewer' as const,
      })),
      findActiveProcessingRun: vi.fn(async () => null),
      findLatestCompletedRunByHash: vi.fn(async () => existingRun),
      listByProject: vi.fn(async () => []),
      findById: vi.fn(async () => ({
        id: REQ_1,
        projectId: PROJECT_1,
        sourceMeetingId: MEETING_1,
        code: 'REQ-001',
        title: 'Auth',
        description: 'Email auth',
        category: 'functional',
        status: 'pending' as const,
        aiConfidence: 0.9,
        evidenceAvailability: 'verified' as const,
        humanReviewStatus: 'pending_review' as const,
        clientApprovalStatus: 'draft' as const,
        createdAt: '2026-12-06T10:00:00.000Z',
        updatedAt: '2026-12-06T10:00:00.000Z',
      })),
    };

    const extractor = new RequirementExtractionService(
      repoMock as never,
      () =>
        ({
          id: 'gemini',
          promptVersion: '2.0.0',
          extractFromTranscriptChunk: providerCall,
        }) as unknown as StructuredRequirementProvider,
    );

    // Project viewer (non-owner org member with viewer project role) denied write extraction
    await expect(
      extractor.extractFromMeeting(
        {
          userId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          organizationId: ORG_A,
          organizationRole: 'member',
        },
        MEETING_1,
      ),
    ).rejects.toBeInstanceOf(RequirementAuthorizationError);

    // Authorized owner gets idempotent cached run without burning Gemini credits
    repoMock.getProjectAccess.mockResolvedValueOnce({
      exists: true,
      projectOwnerId: USER_1,
      projectCreatedBy: USER_1,
      projectMemberRole: 'lead' as unknown as 'viewer',
    });

    const reusedRes = await extractor.extractFromMeeting(
      { userId: USER_1, organizationId: ORG_A, organizationRole: 'owner' },
      MEETING_1,
    );
    expect(reusedRes.reused).toBe(true);
    expect(providerCall).not.toHaveBeenCalled();

    // Viewer cannot review requirements
    const reqService = new RequirementService(repoMock as never);
    await expect(
      reqService.reviewRequirement(
        { userId: USER_1, organizationId: ORG_A, organizationRole: 'viewer' },
        REQ_1,
        { action: 'confirm' },
      ),
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('migration 000006 enforces foreign keys, immutable original AI snapshots, unique dedupe indexes & RLS', () => {
    const sqlPath = path.join(
      process.cwd(),
      'supabase/migrations/20261206000006_ai_requirement_extraction.sql',
    );
    const sql = fs.readFileSync(sqlPath, 'utf8');

    expect(sql).toContain('create table if not exists public.ai_extraction_runs');
    expect(sql).toContain('create table if not exists public.requirement_reviews');
    expect(sql).toContain('idx_requirements_project_dedupe_unique');
    expect(sql).toContain('idx_requirement_evidence_unique_quote');
    expect(sql).toContain('new.original_ai_description := old.original_ai_description');
    expect(sql).toContain('enable row level security');
    expect(sql).toContain('requirements_org_guard');
    expect(sql).toContain('requirement_evidence_org_guard');
  });
});
