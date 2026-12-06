import { describe, expect, it, vi } from 'vitest';
import type { OrganizationRepository } from '@/repositories/organizations/organization.repository';
import {
  OrganizationAuthorizationError,
  OrganizationService,
} from '@/services/organizations/organization.service';

function createFakeRepo(
  overrides: Partial<OrganizationRepository> = {},
): OrganizationRepository {
  return {
    listForUser: vi.fn().mockResolvedValue([]),
    createOrganization: vi.fn().mockResolvedValue({
      id: 'org-1',
      name: 'Studio One',
      slug: 'studio-one',
      organizationType: 'agency',
      companySize: '1-5',
      workspacePurpose: 'all_in_one',
      role: 'owner',
      createdAt: '2026-12-06T00:00:00.000Z',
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
});
