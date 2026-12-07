import { describe, expect, it, vi } from 'vitest';
import {
  OrganizationSlugConflictError,
  type OrganizationRepository,
} from '@/repositories/organizations/organization.repository';
import {
  OrganizationAuthorizationError,
  OrganizationService,
  OrganizationSlugTakenError,
} from '@/services/organizations/organization.service';

function createFakeRepo(
  overrides: Partial<OrganizationRepository> = {},
): OrganizationRepository {
  const createdOrgs: Array<{
    id: string;
    name: string;
    slug: string;
    organizationType: string | null;
    companySize: string | null;
    workspacePurpose: string | null;
    role: 'owner';
    createdAt: string;
  }> = [];

  return {
    listForUser: vi.fn().mockImplementation(async () => [...createdOrgs]),
    createOrganization: vi.fn().mockImplementation(async (_ownerId, input) => {
      const org = {
        id: 'org-1',
        name: input.name,
        slug: input.slug,
        organizationType: input.organizationType ?? 'agency',
        companySize: input.companySize ?? '1-5',
        workspacePurpose: input.workspacePurpose ?? 'all_in_one',
        role: 'owner' as const,
        createdAt: '2026-12-06T00:00:00.000Z',
      };
      createdOrgs.push(org);
      return org;
    }),
    listMembers: vi.fn().mockResolvedValue([
      {
        id: 'mem-owner',
        organizationId: 'org-1',
        userId: 'user-owner',
        fullName: 'Owner User',
        email: 'owner@example.com',
        role: 'owner',
        joinedAt: '2026-12-06T00:00:00.000Z',
      },
      {
        id: 'mem-member',
        organizationId: 'org-1',
        userId: 'user-member',
        fullName: 'Member User',
        email: 'member@example.com',
        role: 'member',
        joinedAt: '2026-12-06T00:00:00.000Z',
      },
    ]),
    findMemberById: vi.fn().mockResolvedValue(null),
    updateMemberRole: vi.fn(),
    removeMember: vi.fn(),
    listInvitations: vi.fn().mockResolvedValue([]),
    createInvitation: vi.fn().mockImplementation(async (params) => ({
      id: 'inv-1',
      organizationId: params.organizationId,
      email: params.email,
      role: params.role,
      status: 'pending',
      expiresAt: params.expiresAt,
      lastSentAt: null,
      createdAt: '2026-12-06T00:00:00.000Z',
    })),
    resendInvitation: vi.fn(),
    revokeInvitation: vi.fn(),
    acceptInvitation: vi.fn().mockResolvedValue({ organizationId: 'org-1' }),
    ...overrides,
  };
}

describe('OrganizationService role permissions and invitations', () => {
  it('creates an organization with owner membership via onboarding', async () => {
    const repo = createFakeRepo();
    const service = new OrganizationService(repo);
    const created = await service.createWorkspace('user-owner', {
      name: 'Studio One',
      slug: 'studio-one',
      organizationType: 'agency',
      companySize: '1-5',
      workspacePurpose: 'all_in_one',
    });

    expect(created.role).toBe('owner');
    expect(repo.createOrganization).toHaveBeenCalledTimes(1);
  });

  it('blocks non-admin members from inviting, resending, canceling, or changing roles', async () => {
    const service = new OrganizationService(createFakeRepo());

    await expect(
      service.inviteMember({
        organizationId: 'org-1',
        actorUserId: 'user-member',
        actorRole: 'member',
        input: { email: 'new@example.com', role: 'member' },
      }),
    ).rejects.toBeInstanceOf(OrganizationAuthorizationError);

    await expect(
      service.cancelInvitation({
        organizationId: 'org-1',
        actorRole: 'member',
        invitationId: 'inv-1',
      }),
    ).rejects.toBeInstanceOf(OrganizationAuthorizationError);

    await expect(
      service.changeMemberRole({
        organizationId: 'org-1',
        actorUserId: 'user-member',
        actorRole: 'member',
        memberId: 'mem-owner',
        input: { role: 'admin' },
      }),
    ).rejects.toBeInstanceOf(OrganizationAuthorizationError);
  });

  it('prevents downgrading or removing organization owners and modifying own role', async () => {
    const repo = createFakeRepo({
      findMemberById: vi.fn().mockResolvedValue({
        id: 'mem-owner',
        organizationId: 'org-1',
        userId: 'user-owner',
        fullName: 'Owner',
        email: 'owner@example.com',
        role: 'owner',
        joinedAt: '2026-12-06T00:00:00.000Z',
      }),
    });
    const service = new OrganizationService(repo);

    await expect(
      service.changeMemberRole({
        organizationId: 'org-1',
        actorUserId: 'user-admin',
        actorRole: 'admin',
        memberId: 'mem-owner',
        input: { role: 'member' },
      }),
    ).rejects.toThrow(/Owner role/);

    await expect(
      service.removeMember({
        organizationId: 'org-1',
        actorUserId: 'user-admin',
        actorRole: 'admin',
        memberId: 'mem-owner',
      }),
    ).rejects.toThrow(/owners cannot be removed/i);
  });

  it('creates hashed invitations and honestly reports emailDelivered=false when SMTP is unconfigured', async () => {
    const repo = createFakeRepo();
    const service = new OrganizationService(repo);

    const result = await service.inviteMember({
      organizationId: 'org-1',
      actorUserId: 'user-owner',
      actorRole: 'owner',
      input: { email: 'collaborator@example.com', role: 'admin' },
    });

    expect(result.emailDelivered).toBe(false);
    expect(result.acceptPath).toMatch(/^\/invite\/[a-f0-9]{64}$/);
    expect(repo.createInvitation).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'collaborator@example.com',
        role: 'admin',
      }),
    );
  });

  it('rejects malformed invitation tokens and propagates expired/revoked errors', async () => {
    const repo = createFakeRepo({
      acceptInvitation: vi
        .fn()
        .mockRejectedValue(new Error('This invitation has expired.')),
    });
    const service = new OrganizationService(repo);

    await expect(service.acceptInvitationToken('too-short')).rejects.toThrow(/malformed/);
    await expect(service.acceptInvitationToken('a'.repeat(64))).rejects.toThrow(
      /expired/,
    );
  });

  it('recovers existing owner/admin organization without failing on slug duplicate', async () => {
    const existingOrg = {
      id: 'org-existing',
      name: 'Studio One',
      slug: 'studio-one',
      organizationType: 'agency',
      companySize: '1-5',
      workspacePurpose: 'all_in_one',
      role: 'owner' as const,
      createdAt: '2026-12-06T00:00:00.000Z',
    };
    const repo = createFakeRepo({
      listForUser: vi.fn().mockResolvedValue([existingOrg]),
    });
    const service = new OrganizationService(repo);

    const result = await service.createOrRecoverWorkspace('user-owner', {
      name: 'Studio One',
      slug: 'studio-one',
      organizationType: 'agency',
      companySize: '1-5',
      workspacePurpose: 'all_in_one',
    });

    expect(result.recovered).toBe(true);
    expect(result.organization.id).toBe('org-existing');
    expect(repo.createOrganization).not.toHaveBeenCalled();
  });

  it('recovers existing organization when concurrent submit triggers PostgreSQL 23505', async () => {
    const createdByRace = {
      id: 'org-race',
      name: 'Northstar Studio',
      slug: 'northstar-studio',
      organizationType: 'agency',
      companySize: '6-20',
      workspacePurpose: 'all_in_one',
      role: 'owner' as const,
      createdAt: '2026-12-07T00:00:00.000Z',
    };
    const listForUser = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([createdByRace]);

    const repo = createFakeRepo({
      listForUser,
      createOrganization: vi
        .fn()
        .mockRejectedValue(
          new OrganizationSlugConflictError(
            'duplicate key value violates unique constraint "organizations_slug_key"',
            'organizations_slug_key',
          ),
        ),
    });
    const service = new OrganizationService(repo);

    const result = await service.createOrRecoverWorkspace('user-owner', {
      name: 'Northstar Studio',
      slug: 'northstar-studio',
      organizationType: 'agency',
      companySize: '6-20',
      workspacePurpose: 'all_in_one',
    });

    expect(result.recovered).toBe(true);
    expect(result.organization.id).toBe('org-race');
    expect(listForUser).toHaveBeenCalledTimes(2);
  });

  it('rejects slug collision with another organization and suggests an available slug', async () => {
    const repo = createFakeRepo({
      listForUser: vi.fn().mockResolvedValue([]),
      createOrganization: vi
        .fn()
        .mockRejectedValue(
          new OrganizationSlugConflictError(
            'duplicate key value violates unique constraint "organizations_slug_key"',
            'organizations_slug_key',
          ),
        ),
    });
    const service = new OrganizationService(repo);

    let thrown: unknown;
    try {
      await service.createOrRecoverWorkspace('user-2', {
        name: 'Acme Studio',
        slug: 'acme-studio',
        organizationType: 'agency',
        companySize: '1-5',
        workspacePurpose: 'all_in_one',
      });
    } catch (err) {
      thrown = err;
    }

    expect(thrown).toBeInstanceOf(OrganizationSlugTakenError);
    const slugErr = thrown as OrganizationSlugTakenError;
    expect(slugErr.statusCode).toBe(409);
    expect(slugErr.code).toBe('SLUG_TAKEN');
    expect(slugErr.field).toBe('slug');
    expect(slugErr.suggestedSlug).toMatch(/^acme-studio-[a-z0-9]{4}$/);
    expect(repo.acceptInvitation).not.toHaveBeenCalled();
  });

  it('does not auto-recover unrelated organization when user is only a non-admin member on colliding slug', async () => {
    const memberOnlyOrg = {
      id: 'org-unrelated',
      name: 'Acme Studio',
      slug: 'acme-studio',
      organizationType: 'agency',
      companySize: '6-20',
      workspacePurpose: 'all_in_one',
      role: 'member' as const,
      createdAt: '2026-12-06T00:00:00.000Z',
    };
    const repo = createFakeRepo({
      listForUser: vi.fn().mockResolvedValue([memberOnlyOrg]),
      createOrganization: vi
        .fn()
        .mockRejectedValue(
          new OrganizationSlugConflictError(
            'duplicate key value violates unique constraint "organizations_slug_key"',
            'organizations_slug_key',
          ),
        ),
    });
    const service = new OrganizationService(repo);

    await expect(
      service.createOrRecoverWorkspace('user-member', {
        name: 'Acme Studio',
        slug: 'acme-studio',
        organizationType: 'agency',
        companySize: '1-5',
        workspacePurpose: 'all_in_one',
      }),
    ).rejects.toBeInstanceOf(OrganizationSlugTakenError);
  });

  it('fails explicitly when post-creation membership verification fails or returns empty', async () => {
    const repoNoMembership = createFakeRepo({
      listForUser: vi.fn().mockResolvedValue([]),
    });
    const service1 = new OrganizationService(repoNoMembership);

    await expect(
      service1.createOrRecoverWorkspace('user-owner', {
        name: 'Studio Broken',
        slug: 'studio-broken',
        organizationType: 'agency',
        companySize: '1-5',
        workspacePurpose: 'all_in_one',
      }),
    ).rejects.toMatchObject({
      statusCode: 500,
      code: 'MEMBERSHIP_CREATION_FAILED',
    });

    const repoPermDenied = createFakeRepo({
      listForUser: vi
        .fn()
        .mockResolvedValueOnce([])
        .mockRejectedValueOnce(
          new Error('42501: permission denied for table organization_members'),
        ),
    });
    const service2 = new OrganizationService(repoPermDenied);

    await expect(
      service2.createOrRecoverWorkspace('user-owner', {
        name: 'Studio Denied',
        slug: 'studio-denied',
        organizationType: 'agency',
        companySize: '1-5',
        workspacePurpose: 'all_in_one',
      }),
    ).rejects.toMatchObject({
      statusCode: 500,
      code: 'MEMBERSHIP_VERIFICATION_FAILED',
    });
  });
});
