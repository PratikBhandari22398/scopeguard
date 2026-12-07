import { randomBytes } from 'node:crypto';
import { generateInvitationToken, hashInvitationToken } from '@/lib/security/tokens';
import {
  createOrganizationSchema,
  inviteMemberSchema,
  updateMemberRoleSchema,
  type CreateOrganizationInput,
  type InviteMemberInput,
  type UpdateMemberRoleInput,
} from '@/lib/validations/organization';
import {
  isOrganizationSlugConflictError,
  type OrganizationInvitationRecord,
  type OrganizationMemberRecord,
  type OrganizationRepository,
  type OrganizationSummary,
} from '@/repositories/organizations/organization.repository';
import type { OrgMemberRole } from '@/types/database';

export class OrganizationAuthorizationError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly field?: string;
  readonly suggestedSlug?: string;

  constructor(
    message: string,
    statusCode = 403,
    options?: { code?: string; field?: string; suggestedSlug?: string },
  ) {
    super(message);
    this.name = 'OrganizationAuthorizationError';
    this.statusCode = statusCode;
    this.code = options?.code ?? 'ORGANIZATION_ERROR';
    this.field = options?.field;
    this.suggestedSlug = options?.suggestedSlug;
  }
}

export class OrganizationSlugTakenError extends OrganizationAuthorizationError {
  constructor(suggestedSlug: string) {
    super(
      `This workspace URL slug is already in use by another organization. Choose another slug or try "${suggestedSlug}".`,
      409,
      {
        code: 'SLUG_TAKEN',
        field: 'slug',
        suggestedSlug,
      },
    );
    this.name = 'OrganizationSlugTakenError';
  }
}

export interface CreateOrRecoverWorkspaceResult {
  organization: OrganizationSummary;
  recovered: boolean;
}

function buildSuggestedSlug(baseSlug: string, existingSlugs: Set<string>): string {
  const cleanBase = baseSlug.replace(/-+$/g, '').slice(0, 52).replace(/-+$/g, '');
  const prefix = cleanBase.length >= 2 ? cleanBase : 'workspace';

  for (let i = 0; i < 6; i += 1) {
    const suffix = randomBytes(3).toString('hex').slice(0, 4);
    const candidate = `${prefix}-${suffix}`;
    if (!existingSlugs.has(candidate)) {
      return candidate;
    }
  }

  return `${prefix}-${Date.now().toString(36).slice(-4)}`;
}

export interface InvitationDispatchResult {
  invitation: OrganizationInvitationRecord;
  acceptPath: string;
  emailDelivered: boolean;
  emailDeliveryNote: string;
}

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function canManageOrganization(role: OrgMemberRole): boolean {
  return role === 'owner' || role === 'admin';
}

export class OrganizationService {
  constructor(private readonly organizationRepository: OrganizationRepository) {}

  async listUserOrganizations(userId: string): Promise<OrganizationSummary[]> {
    return this.organizationRepository.listForUser(userId);
  }

  private findRecoverableOrganization(
    organizations: OrganizationSummary[],
    slug: string,
  ): OrganizationSummary | undefined {
    return organizations.find(
      (org) => org.slug === slug && (org.role === 'owner' || org.role === 'admin'),
    );
  }

  async createOrRecoverWorkspace(
    ownerUserId: string,
    input: CreateOrganizationInput,
  ): Promise<CreateOrRecoverWorkspaceResult> {
    const validated = createOrganizationSchema.parse(input);
    const existingOrgs = await this.organizationRepository.listForUser(ownerUserId);

    const alreadyOwned = this.findRecoverableOrganization(existingOrgs, validated.slug);
    if (alreadyOwned) {
      return { organization: alreadyOwned, recovered: true };
    }

    try {
      const organization = await this.organizationRepository.createOrganization(
        ownerUserId,
        {
          name: validated.name,
          slug: validated.slug,
          organizationType: validated.organizationType,
          companySize: validated.companySize,
          workspacePurpose: validated.workspacePurpose,
        },
      );

      // Confirm authenticated session can read back the new workspace & owner membership
      let verifiedOrgs: OrganizationSummary[];
      try {
        verifiedOrgs = await this.organizationRepository.listForUser(ownerUserId);
      } catch (verifyErr) {
        const reason =
          verifyErr instanceof Error ? verifyErr.message : 'Database lookup failed.';
        throw new OrganizationAuthorizationError(
          `Workspace was created, but reading your owner membership failed (${reason}). Check Supabase table GRANT/RLS permissions for authenticated users.`,
          500,
          { code: 'MEMBERSHIP_VERIFICATION_FAILED' },
        );
      }

      const confirmed = verifiedOrgs.find((org) => org.id === organization.id);
      if (!confirmed) {
        throw new OrganizationAuthorizationError(
          'Workspace creation did not produce a readable owner membership for your session. Verify organization_members creation and RLS policies.',
          500,
          { code: 'MEMBERSHIP_CREATION_FAILED' },
        );
      }

      return { organization: confirmed, recovered: false };
    } catch (error) {
      if (!isOrganizationSlugConflictError(error)) {
        throw error;
      }

      // Re-check user memberships in case a concurrent/previous submission just committed
      const refreshedOrgs = await this.organizationRepository.listForUser(ownerUserId);
      const recovered = this.findRecoverableOrganization(refreshedOrgs, validated.slug);
      if (recovered) {
        return { organization: recovered, recovered: true };
      }

      const takenByUserOrgs = new Set(refreshedOrgs.map((org) => org.slug));
      throw new OrganizationSlugTakenError(
        buildSuggestedSlug(validated.slug, takenByUserOrgs),
      );
    }
  }

  async createWorkspace(
    ownerUserId: string,
    input: CreateOrganizationInput,
  ): Promise<OrganizationSummary> {
    const result = await this.createOrRecoverWorkspace(ownerUserId, input);
    return result.organization;
  }

  async listTeamData(
    organizationId: string,
    actorRole: OrgMemberRole,
  ): Promise<{
    members: OrganizationMemberRecord[];
    invitations: OrganizationInvitationRecord[];
  }> {
    const members = await this.organizationRepository.listMembers(organizationId);
    const invitations = canManageOrganization(actorRole)
      ? await this.organizationRepository.listInvitations(organizationId)
      : [];
    return { members, invitations };
  }

  async inviteMember(params: {
    organizationId: string;
    actorUserId: string;
    actorRole: OrgMemberRole;
    input: InviteMemberInput;
  }): Promise<InvitationDispatchResult> {
    if (!canManageOrganization(params.actorRole)) {
      throw new OrganizationAuthorizationError(
        'Only organization owners and admins can invite team members.',
      );
    }

    const validated = inviteMemberSchema.parse(params.input);
    const existingMembers = await this.organizationRepository.listMembers(
      params.organizationId,
    );
    const alreadyMember = existingMembers.some(
      (m) => m.email.toLowerCase() === validated.email,
    );
    if (alreadyMember) {
      throw new OrganizationAuthorizationError(
        'This email address already belongs to an organization member.',
        409,
      );
    }

    const { rawToken, tokenHash } = generateInvitationToken();
    const expiresAt = new Date(Date.now() + INVITATION_TTL_MS).toISOString();

    const invitation = await this.organizationRepository.createInvitation({
      organizationId: params.organizationId,
      email: validated.email,
      role: validated.role,
      tokenHash,
      invitedBy: params.actorUserId,
      expiresAt,
    });

    return {
      invitation,
      acceptPath: `/invite/${rawToken}`,
      emailDelivered: false,
      emailDeliveryNote:
        'Supabase SMTP / server invitation email dispatch is not configured. Share the generated invite link securely with your teammate, or configure Supabase Auth SMTP + SUPABASE_SERVICE_ROLE_KEY to enable automated email delivery.',
    };
  }

  async resendInvitation(params: {
    organizationId: string;
    actorRole: OrgMemberRole;
    invitationId: string;
  }): Promise<InvitationDispatchResult> {
    if (!canManageOrganization(params.actorRole)) {
      throw new OrganizationAuthorizationError(
        'Only organization owners and admins can resend invitations.',
      );
    }

    const { rawToken, tokenHash } = generateInvitationToken();
    const expiresAt = new Date(Date.now() + INVITATION_TTL_MS).toISOString();

    const invitation = await this.organizationRepository.resendInvitation({
      organizationId: params.organizationId,
      invitationId: params.invitationId,
      tokenHash,
      expiresAt,
    });

    return {
      invitation,
      acceptPath: `/invite/${rawToken}`,
      emailDelivered: false,
      emailDeliveryNote:
        'Invitation token rotated and extended for 7 days. Email delivery is not configured; share the updated invite link manually.',
    };
  }

  async cancelInvitation(params: {
    organizationId: string;
    actorRole: OrgMemberRole;
    invitationId: string;
  }): Promise<void> {
    if (!canManageOrganization(params.actorRole)) {
      throw new OrganizationAuthorizationError(
        'Only organization owners and admins can cancel invitations.',
      );
    }

    await this.organizationRepository.revokeInvitation(
      params.organizationId,
      params.invitationId,
    );
  }

  async changeMemberRole(params: {
    organizationId: string;
    actorUserId: string;
    actorRole: OrgMemberRole;
    memberId: string;
    input: UpdateMemberRoleInput;
  }): Promise<OrganizationMemberRecord> {
    if (!canManageOrganization(params.actorRole)) {
      throw new OrganizationAuthorizationError(
        'Only organization owners and admins can update member roles.',
      );
    }

    const validated = updateMemberRoleSchema.parse(params.input);
    const target = await this.organizationRepository.findMemberById(
      params.organizationId,
      params.memberId,
    );

    if (!target) {
      throw new OrganizationAuthorizationError('Organization member not found.', 404);
    }

    if (target.role === 'owner') {
      throw new OrganizationAuthorizationError(
        'Owner role cannot be downgraded via member role management.',
      );
    }

    if (target.userId === params.actorUserId) {
      throw new OrganizationAuthorizationError(
        'You cannot modify your own organization role.',
      );
    }

    return this.organizationRepository.updateMemberRole(
      params.organizationId,
      params.memberId,
      validated.role,
    );
  }

  async removeMember(params: {
    organizationId: string;
    actorUserId: string;
    actorRole: OrgMemberRole;
    memberId: string;
  }): Promise<void> {
    if (!canManageOrganization(params.actorRole)) {
      throw new OrganizationAuthorizationError(
        'Only organization owners and admins can remove team members.',
      );
    }

    const target = await this.organizationRepository.findMemberById(
      params.organizationId,
      params.memberId,
    );

    if (!target) {
      throw new OrganizationAuthorizationError('Organization member not found.', 404);
    }

    if (target.role === 'owner') {
      throw new OrganizationAuthorizationError(
        'Organization owners cannot be removed directly.',
      );
    }

    if (
      params.actorRole === 'admin' &&
      target.role === 'admin' &&
      target.userId !== params.actorUserId
    ) {
      throw new OrganizationAuthorizationError(
        'Only an organization owner can remove another admin.',
      );
    }

    await this.organizationRepository.removeMember(
      params.organizationId,
      params.memberId,
    );
  }

  async acceptInvitationToken(rawToken: string): Promise<{ organizationId: string }> {
    const trimmed = rawToken.trim();
    if (!trimmed || trimmed.length < 32) {
      throw new OrganizationAuthorizationError('Invitation token is malformed.', 400);
    }
    const tokenHash = hashInvitationToken(trimmed);
    return this.organizationRepository.acceptInvitation(tokenHash);
  }
}
