import { describe, expect, it, vi } from 'vitest';
import type {
  ProjectDependentCounts,
  ProjectRepository,
} from '@/repositories/projects/project.repository';
import {
  ProjectAuthorizationError,
  ProjectService,
} from '@/services/projects/project.service';
import type {
  CreateProjectInput,
  PaginatedProjectsResult,
  Project,
  ProjectMember,
  UpdateProjectInput,
} from '@/types';
import type { ProjectMemberRole } from '@/types/database';

const ORG_A = '11111111-1111-4111-8111-111111111111';
const ORG_B = '22222222-2222-4222-8222-222222222222';
const USER_OWNER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const USER_MEMBER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const USER_OUTSIDER = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const PROJECT_1 = '99999999-9999-4999-8999-999999999999';

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: PROJECT_1,
    organizationId: ORG_A,
    name: 'Northstar Portal',
    clientName: 'Northstar Logistics',
    clientContactEmail: 'client@northstar.example',
    projectType: 'web_app',
    description: 'Portal buildout',
    status: 'planning',
    startDate: '2026-12-10',
    expectedDeadline: '2027-02-15',
    estimatedBudget: 35000,
    currency: 'USD',
    priority: 'medium',
    ownerUserId: USER_OWNER,
    ownerName: 'Pratik Bhandari',
    ownerEmail: 'pratik@example.com',
    goals: 'Baseline client requirements cleanly',
    notes: null,
    progressPercent: 10,
    activeScopeVersionId: null,
    archivedAt: null,
    createdBy: USER_OWNER,
    createdAt: '2026-12-06T00:00:00.000Z',
    updatedAt: '2026-12-06T00:00:00.000Z',
    members: [],
    ...overrides,
  };
}

function createMockRepo(options?: {
  project?: Project | null;
  orgMembers?: Set<string>;
  projectRoles?: Map<string, ProjectMemberRole>;
  dependentCounts?: ProjectDependentCounts;
}): ProjectRepository {
  let storedProject = options?.project === undefined ? makeProject() : options.project;
  const orgMembers =
    options?.orgMembers ?? new Set([`${ORG_A}:${USER_OWNER}`, `${ORG_A}:${USER_MEMBER}`]);
  const projectRoles = options?.projectRoles ?? new Map<string, ProjectMemberRole>();
  const dependentCounts: ProjectDependentCounts = options?.dependentCounts ?? {
    meetings: 0,
    requirements: 0,
    decisions: 0,
    scopeVersions: 0,
  };

  return {
    listByOrganization: vi.fn(async (orgId): Promise<PaginatedProjectsResult> => ({
      items:
        storedProject && storedProject.organizationId === orgId ? [storedProject] : [],
      total: storedProject && storedProject.organizationId === orgId ? 1 : 0,
      page: 1,
      pageSize: 12,
      totalPages: 1,
    })),
    findById: vi.fn(async (orgId, projectId) => {
      if (!storedProject) return null;
      if (storedProject.organizationId !== orgId || storedProject.id !== projectId) {
        return null;
      }
      return storedProject;
    }),
    create: vi.fn(async (orgId, actorUserId, input: CreateProjectInput) => {
      storedProject = makeProject({
        organizationId: orgId,
        createdBy: actorUserId,
        name: input.name,
        clientName: input.clientName,
        ownerUserId: input.ownerUserId ?? actorUserId,
        status: input.status ?? 'planning',
      });
      return storedProject;
    }),
    update: vi.fn(
      async (
        _orgId,
        _projectId,
        input: UpdateProjectInput & { archivedAt?: string | null },
      ) => {
        if (!storedProject) throw new Error('Missing stored project');
        storedProject = {
          ...storedProject,
          ...input,
        };
        return storedProject;
      },
    ),
    listMembers: vi.fn(async () => storedProject?.members ?? []),
    getMemberRole: vi.fn(async (_projectId, userId) => projectRoles.get(userId) ?? null),
    upsertMember: vi.fn(async (projectId, userId, role): Promise<ProjectMember> => ({
      id: 'member-row-1',
      projectId,
      userId,
      fullName: 'Team Member',
      email: 'member@example.com',
      role,
      createdAt: '2026-12-06T00:00:00.000Z',
    })),
    removeMember: vi.fn(async () => undefined),
    isUserOrganizationMember: vi.fn(async (orgId, userId) =>
      orgMembers.has(`${orgId}:${userId}`),
    ),
    countDependentRecords: vi.fn(async () => dependentCounts),
    deleteEmptyProject: vi.fn(async () => {
      storedProject = null;
    }),
  };
}

describe('ProjectService', () => {
  it('creates a project when owner and assigned members belong to the active org', async () => {
    const repo = createMockRepo({ project: null });
    const service = new ProjectService(repo);

    const project = await service.createProject(
      { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
      {
        name: 'ScopeGuard Client App',
        clientName: 'Acme Corp',
        status: 'planning',
        ownerUserId: USER_OWNER,
        assignedMemberIds: [USER_MEMBER],
      },
    );

    expect(project.organizationId).toBe(ORG_A);
    expect(project.name).toBe('ScopeGuard Client App');
    expect(repo.create).toHaveBeenCalledTimes(1);
  });

  it('blocks organization viewers from creating projects', async () => {
    const repo = createMockRepo({ project: null });
    const service = new ProjectService(repo);

    await expect(
      service.createProject(
        { userId: USER_MEMBER, organizationId: ORG_A, organizationRole: 'viewer' },
        { name: 'Unauthorized Project', clientName: 'Acme Corp' },
      ),
    ).rejects.toMatchObject({ statusCode: 403 });
  });

  it('rejects project creation when owner or assigned member is outside the organization', async () => {
    const repo = createMockRepo({ project: null });
    const service = new ProjectService(repo);

    await expect(
      service.createProject(
        { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
        {
          name: 'Cross Org Test',
          clientName: 'Acme Corp',
          assignedMemberIds: [USER_OUTSIDER],
        },
      ),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('prevents cross-organization reads and updates (returns null / 404)', async () => {
    const repo = createMockRepo({ project: makeProject({ organizationId: ORG_A }) });
    const service = new ProjectService(repo);

    const fetched = await service.getProject(ORG_B, PROJECT_1);
    expect(fetched).toBeNull();

    await expect(
      service.updateProject(
        { userId: USER_OUTSIDER, organizationId: ORG_B, organizationRole: 'owner' },
        PROJECT_1,
        { name: 'Hijacked Name' },
      ),
    ).rejects.toMatchObject({ statusCode: 404 });
  });

  it('validates status transitions and enforces admin permission for archive and restore', async () => {
    const project = makeProject({
      status: 'active',
      ownerUserId: USER_OWNER,
      createdBy: USER_OWNER,
    });
    const repo = createMockRepo({
      project,
      projectRoles: new Map([[USER_MEMBER, 'editor']]),
    });
    const service = new ProjectService(repo);

    // Invalid jump: active -> draft
    await expect(
      service.updateProject(
        { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
        PROJECT_1,
        { status: 'draft' },
      ),
    ).rejects.toMatchObject({ statusCode: 400 });

    // Project editor (not org owner/admin or project lead) cannot archive
    await expect(
      service.updateProject(
        { userId: USER_MEMBER, organizationId: ORG_A, organizationRole: 'member' },
        PROJECT_1,
        { status: 'archived' },
      ),
    ).rejects.toMatchObject({ statusCode: 403 });

    // Owner can archive and archivedAt is populated
    const archived = await service.updateProject(
      { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
      PROJECT_1,
      { status: 'archived' },
    );
    expect(archived.status).toBe('archived');
    expect(archived.archivedAt).toBeTruthy();

    // Owner can restore archived -> planning and archivedAt clears
    const restored = await service.updateProject(
      { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
      PROJECT_1,
      { status: 'planning' },
    );
    expect(restored.status).toBe('planning');
    expect(restored.archivedAt).toBeNull();
  });

  it('rejects merged invalid date range on project update', async () => {
    const repo = createMockRepo({
      project: makeProject({
        startDate: '2026-12-10',
        expectedDeadline: '2027-01-10',
      }),
    });
    const service = new ProjectService(repo);

    await expect(
      service.updateProject(
        { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
        PROJECT_1,
        { expectedDeadline: '2026-12-01' },
      ),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('manages team member assignments and blocks removing the current owner', async () => {
    const repo = createMockRepo({
      project: makeProject({ ownerUserId: USER_OWNER }),
      projectRoles: new Map([[USER_MEMBER, 'editor']]),
    });
    const service = new ProjectService(repo);

    // Editor cannot assign members
    await expect(
      service.assignMember(
        { userId: USER_MEMBER, organizationId: ORG_A, organizationRole: 'member' },
        PROJECT_1,
        { userId: USER_MEMBER, role: 'lead' },
      ),
    ).rejects.toMatchObject({ statusCode: 403 });

    // Owner cannot assign non-org member
    await expect(
      service.assignMember(
        { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
        PROJECT_1,
        { userId: USER_OUTSIDER, role: 'editor' },
      ),
    ).rejects.toMatchObject({ statusCode: 400 });

    // Owner assigns valid org member
    const member = await service.assignMember(
      { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
      PROJECT_1,
      { userId: USER_MEMBER, role: 'editor' },
    );
    expect(member.userId).toBe(USER_MEMBER);
    expect(member.role).toBe('editor');

    // Cannot remove current project owner directly
    await expect(
      service.removeMember(
        { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
        PROJECT_1,
        USER_OWNER,
      ),
    ).rejects.toBeInstanceOf(ProjectAuthorizationError);
  });

  it('blocks permanent deletion when dependent project history exists, allows when empty', async () => {
    const repoWithHistory = createMockRepo({
      project: makeProject(),
      dependentCounts: {
        meetings: 1,
        requirements: 0,
        decisions: 0,
        scopeVersions: 0,
      },
    });
    const serviceWithHistory = new ProjectService(repoWithHistory);

    await expect(
      serviceWithHistory.deleteProjectSafely(
        { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
        PROJECT_1,
      ),
    ).rejects.toMatchObject({ statusCode: 409 });

    const emptyRepo = createMockRepo({ project: makeProject() });
    const emptyService = new ProjectService(emptyRepo);
    const result = await emptyService.deleteProjectSafely(
      { userId: USER_OWNER, organizationId: ORG_A, organizationRole: 'owner' },
      PROJECT_1,
    );
    expect(result).toEqual({ mode: 'deleted' });
    expect(emptyRepo.deleteEmptyProject).toHaveBeenCalledWith(ORG_A, PROJECT_1);
  });
});
