import { generateInvitationToken, hashInvitationToken } from '@/lib/security/tokens';
import {
  createOrganizationSchema,
  inviteMemberSchema,
  updateMemberRoleSchema,
  type CreateOrganizationInput,
  type InviteMemberInput,
  type UpdateMemberRoleInput,
} from '@/lib/validations/organization';
import type {
  OrganizationInvitationRecord,
  OrganizationMemberRecord,
  OrganizationRepository,
  OrganizationSummary,
} from '@/repositories/organizations/organization.repository';
import type { OrgMemberRole } from '@/types/database';

export class OrganizationAuthorizationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 403) {
    super(message);
    this.name = 'OrganizationAuthorizationError';
    this.statusCode = statusCode;
  }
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

  async createWorkspace(
    ownerUserId: string,
    input: CreateOrganizationInput,
  ): Promise<OrganizationSummary> {
    const validated = createOrganizationSchema.parse(input);
    return this.organizationRepository.createOrganization(ownerUserId, {
      name: validated.name,
      slug: validated.slug,
      organizationType: validated.organizationType,
      companySize: validated.companySize,
      workspacePurpose: validated.workspacePurpose,
    });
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
