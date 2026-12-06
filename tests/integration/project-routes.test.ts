import { NextRequest, NextResponse } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ORG_A = '11111111-1111-4111-8111-111111111111';
const ORG_B = '22222222-2222-4222-8222-222222222222';
const USER_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const PROJECT_1 = '99999999-9999-4999-8999-999999999999';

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
  GET as listProjectsGet,
  POST as createProjectPost,
} from '@/app/api/projects/route';
import {
  DELETE as deleteProjectDelete,
  GET as getProjectGet,
  PATCH as patchProjectPatch,
} from '@/app/api/projects/[projectId]/route';
import {
  DELETE as removeMemberDelete,
  GET as listMembersGet,
  POST as assignMemberPost,
} from '@/app/api/projects/[projectId]/members/route';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import type { Project, ProjectMember } from '@/types';

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: PROJECT_1,
    organizationId: ORG_A,
    name: 'Northstar Portal',
    clientName: 'Northstar Logistics',
    clientContactEmail: 'pm@northstar.example',
    projectType: 'web_app',
    description: 'Client onboarding portal',
    status: 'planning',
    startDate: '2026-12-10',
    expectedDeadline: '2027-02-28',
    estimatedBudget: 40000,
    currency: 'USD',
    priority: 'medium',
    ownerUserId: USER_1,
    ownerName: 'Pratik Bhandari',
    ownerEmail: 'pratik@example.com',
    goals: 'Maintain clean baseline',
    notes: null,
    progressPercent: 0,
    activeScopeVersionId: null,
    archivedAt: null,
    createdBy: USER_1,
    createdAt: '2026-12-06T00:00:00.000Z',
    updatedAt: '2026-12-06T00:00:00.000Z',
    members: [],
    ...overrides,
  };
}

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

describe('Project API Routes & Repository Tenant Isolation', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockRequireActiveOrgApiAuth.mockReset();
    mockCreateSupabaseServerClient.mockReset();
  });

  it('passes through guard rejection when unauthenticated or missing organization', async () => {
    mockRequireActiveOrgApiAuth.mockResolvedValue({
      ok: false,
      response: NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } },
        { status: 401 },
      ),
    });

    const res = await listProjectsGet(
      new NextRequest('http://localhost:3000/api/projects'),
    );
    expect(res.status).toBe(401);
  });

  it('lists and creates projects scoped to the active organization', async () => {
    setAuth('owner', ORG_A);
    const created = makeProject();

    const listSpy = vi
      .spyOn(SupabaseProjectRepository.prototype, 'listByOrganization')
      .mockResolvedValue({
        items: [created],
        total: 1,
        page: 1,
        pageSize: 9,
        totalPages: 1,
      });

    const listRes = await listProjectsGet(
      new NextRequest(
        'http://localhost:3000/api/projects?search=Northstar&status=planning&sortBy=updated_at',
      ),
    );
    expect(listRes.status).toBe(200);
    expect(listSpy).toHaveBeenCalledWith(
      ORG_A,
      expect.objectContaining({ search: 'Northstar', status: 'planning' }),
    );

    vi.spyOn(
      SupabaseProjectRepository.prototype,
      'isUserOrganizationMember',
    ).mockResolvedValue(true);
    const createSpy = vi
      .spyOn(SupabaseProjectRepository.prototype, 'create')
      .mockResolvedValue(created);

    const createRes = await createProjectPost(
      new NextRequest('http://localhost:3000/api/projects', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'Northstar Portal',
          clientName: 'Northstar Logistics',
          status: 'planning',
          priority: 'high',
          startDate: '2026-12-10',
          expectedDeadline: '2027-02-28',
          assignedMemberIds: [USER_2],
        }),
      }),
    );

    expect(createRes.status).toBe(201);
    expect(createSpy).toHaveBeenCalledWith(
      ORG_A,
      USER_1,
      expect.objectContaining({
        name: 'Northstar Portal',
        clientName: 'Northstar Logistics',
      }),
    );
  });

  it('returns 400 on invalid create payload or invalid UUID param', async () => {
    setAuth('owner', ORG_A);

    const badCreate = await createProjectPost(
      new NextRequest('http://localhost:3000/api/projects', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'X',
          clientName: 'C',
          startDate: '2027-03-01',
          expectedDeadline: '2027-02-01',
        }),
      }),
    );
    expect(badCreate.status).toBe(400);

    const badGet = await getProjectGet(
      new NextRequest('http://localhost:3000/api/projects/not-a-uuid'),
      { params: Promise.resolve({ projectId: 'not-a-uuid' }) },
    );
    expect(badGet.status).toBe(400);
  });

  it('returns 404 when accessing a project outside active organization', async () => {
    setAuth('owner', ORG_B);
    vi.spyOn(SupabaseProjectRepository.prototype, 'findById').mockResolvedValue(null);

    const res = await getProjectGet(
      new NextRequest(`http://localhost:3000/api/projects/${PROJECT_1}`),
      { params: Promise.resolve({ projectId: PROJECT_1 }) },
    );
    expect(res.status).toBe(404);
  });

  it('blocks viewers from patching projects and validates status transitions', async () => {
    setAuth('viewer', ORG_A);
    vi.spyOn(SupabaseProjectRepository.prototype, 'findById').mockResolvedValue(
      makeProject(),
    );

    const viewerPatch = await patchProjectPatch(
      new NextRequest(`http://localhost:3000/api/projects/${PROJECT_1}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: 'Viewer Edit Attempt' }),
      }),
      { params: Promise.resolve({ projectId: PROJECT_1 }) },
    );
    expect(viewerPatch.status).toBe(403);

    setAuth('owner', ORG_A);
    const validUpdate = makeProject({ status: 'active' });
    vi.spyOn(SupabaseProjectRepository.prototype, 'update').mockResolvedValue(
      validUpdate,
    );

    const ownerPatch = await patchProjectPatch(
      new NextRequest(`http://localhost:3000/api/projects/${PROJECT_1}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ status: 'active' }),
      }),
      { params: Promise.resolve({ projectId: PROJECT_1 }) },
    );
    expect(ownerPatch.status).toBe(200);
    const json = await ownerPatch.json();
    expect(json.project.status).toBe('active');
  });

  it('enforces safe deletion (409 when history exists, 200 when empty)', async () => {
    setAuth('owner', ORG_A);
    vi.spyOn(SupabaseProjectRepository.prototype, 'findById').mockResolvedValue(
      makeProject(),
    );
    vi.spyOn(
      SupabaseProjectRepository.prototype,
      'countDependentRecords',
    ).mockResolvedValueOnce({
      meetings: 2,
      requirements: 0,
      decisions: 0,
      scopeVersions: 0,
    });

    const conflictRes = await deleteProjectDelete(
      new NextRequest(`http://localhost:3000/api/projects/${PROJECT_1}`, {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ projectId: PROJECT_1 }) },
    );
    expect(conflictRes.status).toBe(409);

    vi.spyOn(
      SupabaseProjectRepository.prototype,
      'countDependentRecords',
    ).mockResolvedValueOnce({
      meetings: 0,
      requirements: 0,
      decisions: 0,
      scopeVersions: 0,
    });
    const deleteSpy = vi
      .spyOn(SupabaseProjectRepository.prototype, 'deleteEmptyProject')
      .mockResolvedValue(undefined);

    const okRes = await deleteProjectDelete(
      new NextRequest(`http://localhost:3000/api/projects/${PROJECT_1}`, {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ projectId: PROJECT_1 }) },
    );
    expect(okRes.status).toBe(200);
    expect(deleteSpy).toHaveBeenCalledWith(ORG_A, PROJECT_1);
  });

  it('supports listing, assigning, and removing project members', async () => {
    setAuth('owner', ORG_A);
    const member: ProjectMember = {
      id: 'm1',
      projectId: PROJECT_1,
      userId: USER_2,
      fullName: 'Teammate',
      email: 'teammate@example.com',
      role: 'editor',
      createdAt: '2026-12-06T00:00:00.000Z',
    };

    vi.spyOn(SupabaseProjectRepository.prototype, 'findById').mockResolvedValue(
      makeProject({ members: [member] }),
    );
    vi.spyOn(
      SupabaseProjectRepository.prototype,
      'isUserOrganizationMember',
    ).mockResolvedValue(true);
    vi.spyOn(SupabaseProjectRepository.prototype, 'upsertMember').mockResolvedValue(
      member,
    );
    vi.spyOn(SupabaseProjectRepository.prototype, 'removeMember').mockResolvedValue(
      undefined,
    );

    const listRes = await listMembersGet(
      new NextRequest(`http://localhost:3000/api/projects/${PROJECT_1}/members`),
      { params: Promise.resolve({ projectId: PROJECT_1 }) },
    );
    expect(listRes.status).toBe(200);
    expect((await listRes.json()).members).toHaveLength(1);

    const assignRes = await assignMemberPost(
      new NextRequest(`http://localhost:3000/api/projects/${PROJECT_1}/members`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ userId: USER_2, role: 'editor' }),
      }),
      { params: Promise.resolve({ projectId: PROJECT_1 }) },
    );
    expect(assignRes.status).toBe(201);

    const removeRes = await removeMemberDelete(
      new NextRequest(`http://localhost:3000/api/projects/${PROJECT_1}/members`, {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ userId: USER_2 }),
      }),
      { params: Promise.resolve({ projectId: PROJECT_1 }) },
    );
    expect(removeRes.status).toBe(200);
  });

  it('applies organization_id and soft-delete filters in SupabaseProjectRepository queries', async () => {
    const eqCalls: Array<[string, unknown]> = [];
    const isCalls: Array<[string, unknown]> = [];

    const queryBuilder = {
      select: vi.fn(() => queryBuilder),
      eq: vi.fn((col: string, val: unknown) => {
        eqCalls.push([col, val]);
        return queryBuilder;
      }),
      is: vi.fn((col: string, val: unknown) => {
        isCalls.push([col, val]);
        return queryBuilder;
      }),
      neq: vi.fn(() => queryBuilder),
      order: vi.fn(() => queryBuilder),
      range: vi.fn(async () => ({ data: [], count: 0, error: null })),
      maybeSingle: vi.fn(async () => ({ data: null, error: null })),
    };

    mockCreateSupabaseServerClient.mockResolvedValue({
      from: vi.fn(() => queryBuilder),
    });

    const repo = new SupabaseProjectRepository();
    await repo.listByOrganization(ORG_A, { page: 1, pageSize: 10 });
    await repo.findById(ORG_B, PROJECT_1);

    expect(eqCalls).toContainEqual(['organization_id', ORG_A]);
    expect(eqCalls).toContainEqual(['organization_id', ORG_B]);
    expect(eqCalls).toContainEqual(['id', PROJECT_1]);
    expect(isCalls).toContainEqual(['deleted_at', null]);
  });
});
