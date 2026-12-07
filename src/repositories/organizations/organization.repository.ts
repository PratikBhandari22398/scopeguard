import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { InvitationStatus, OrgMemberRole } from '@/types/database';

export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  organizationType: string | null;
  companySize: string | null;
  workspacePurpose: string | null;
  role: OrgMemberRole;
  createdAt: string;
}

export interface OrganizationMemberRecord {
  id: string;
  organizationId: string;
  userId: string;
  fullName: string | null;
  email: string;
  role: OrgMemberRole;
  joinedAt: string;
}

export interface OrganizationInvitationRecord {
  id: string;
  organizationId: string;
  email: string;
  role: OrgMemberRole;
  status: InvitationStatus;
  expiresAt: string;
  lastSentAt: string | null;
  createdAt: string;
}

export interface CreateOrganizationParams {
  name: string;
  slug: string;
  organizationType?: string;
  companySize?: string;
  workspacePurpose?: string;
}

export class OrganizationSlugConflictError extends Error {
  readonly code = '23505';
  readonly constraint?: string;

  constructor(message: string, constraint?: string) {
    super(message);
    this.name = 'OrganizationSlugConflictError';
    this.constraint = constraint;
  }
}

export function isOrganizationSlugConflictError(error: unknown): boolean {
  if (error instanceof OrganizationSlugConflictError) return true;
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { code?: unknown; message?: unknown };
  if (candidate.code === '23505') return true;
  if (typeof candidate.message === 'string') {
    const lower = candidate.message.toLowerCase();
    return (
      lower.includes('organizations_slug_key') ||
      lower.includes('duplicate key value violates unique constraint')
    );
  }
  return false;
}

export interface OrganizationRepository {
  listForUser(userId: string): Promise<OrganizationSummary[]>;
  createOrganization(
    ownerUserId: string,
    input: CreateOrganizationParams,
  ): Promise<OrganizationSummary>;
  listMembers(organizationId: string): Promise<OrganizationMemberRecord[]>;
  findMemberById(
    organizationId: string,
    memberId: string,
  ): Promise<OrganizationMemberRecord | null>;
  updateMemberRole(
    organizationId: string,
    memberId: string,
    role: 'admin' | 'member',
  ): Promise<OrganizationMemberRecord>;
  removeMember(organizationId: string, memberId: string): Promise<void>;
  listInvitations(organizationId: string): Promise<OrganizationInvitationRecord[]>;
  createInvitation(params: {
    organizationId: string;
    email: string;
    role: 'admin' | 'member';
    tokenHash: string;
    invitedBy: string;
    expiresAt: string;
  }): Promise<OrganizationInvitationRecord>;
  resendInvitation(params: {
    organizationId: string;
    invitationId: string;
    tokenHash: string;
    expiresAt: string;
  }): Promise<OrganizationInvitationRecord>;
  revokeInvitation(organizationId: string, invitationId: string): Promise<void>;
  acceptInvitation(tokenHash: string): Promise<{ organizationId: string }>;
}

export class SupabaseOrganizationRepository implements OrganizationRepository {
  async listForUser(userId: string): Promise<OrganizationSummary[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('organization_members')
      .select(
        'organization_id, role, created_at, organizations ( id, name, slug, organization_type, company_size, workspace_purpose, created_at )',
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(error.code ? `${error.code}: ${error.message}` : error.message);
    }

    const results: OrganizationSummary[] = [];
    const missingOrgIds: string[] = [];

    for (const row of data ?? []) {
      const org = Array.isArray(row.organizations)
        ? row.organizations[0]
        : row.organizations;
      if (!org) {
        if (row.organization_id) missingOrgIds.push(row.organization_id);
        continue;
      }
      results.push({
        id: org.id,
        name: org.name,
        slug: org.slug,
        organizationType: org.organization_type,
        companySize: org.company_size,
        workspacePurpose: org.workspace_purpose,
        role: row.role,
        createdAt: org.created_at,
      });
    }

    if (missingOrgIds.length > 0 && data) {
      const { data: fallbackOrgs, error: fallbackErr } = await supabase
        .from('organizations')
        .select(
          'id, name, slug, organization_type, company_size, workspace_purpose, created_at',
        )
        .in('id', missingOrgIds);

      if (fallbackErr) {
        throw new Error(
          fallbackErr.code
            ? `${fallbackErr.code}: ${fallbackErr.message}`
            : fallbackErr.message,
        );
      }

      const orgMap = new Map((fallbackOrgs ?? []).map((o) => [o.id, o]));
      for (const row of data) {
        if (!row.organization_id || results.some((r) => r.id === row.organization_id)) {
          continue;
        }
        const org = orgMap.get(row.organization_id);
        if (!org) continue;
        results.push({
          id: org.id,
          name: org.name,
          slug: org.slug,
          organizationType: org.organization_type,
          companySize: org.company_size,
          workspacePurpose: org.workspace_purpose,
          role: row.role,
          createdAt: org.created_at,
        });
      }
    }

    return results;
  }

  async createOrganization(
    _ownerUserId: string,
    input: CreateOrganizationParams,
  ): Promise<OrganizationSummary> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('create_organization_with_owner', {
      org_name: input.name,
      org_slug: input.slug,
      org_type: input.organizationType ?? null,
      org_size: input.companySize ?? null,
      org_purpose: input.workspacePurpose ?? null,
    });

    if (error) {
      if (isOrganizationSlugConflictError(error)) {
        throw new OrganizationSlugConflictError(error.message, 'organizations_slug_key');
      }
      throw new Error(error.message);
    }

    const orgRow = Array.isArray(data) ? data[0] : data;
    if (!orgRow) {
      throw new Error('Organization creation RPC returned no workspace record.');
    }

    return {
      id: orgRow.id,
      name: orgRow.name,
      slug: orgRow.slug,
      organizationType: orgRow.organization_type,
      companySize: orgRow.company_size,
      workspacePurpose: orgRow.workspace_purpose,
      role: 'owner',
      createdAt: orgRow.created_at,
    };
  }

  async listMembers(organizationId: string): Promise<OrganizationMemberRecord[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('organization_members')
      .select(
        'id, organization_id, user_id, role, created_at, profiles ( full_name, email )',
      )
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: true });

    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => {
      const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      return {
        id: row.id,
        organizationId: row.organization_id,
        userId: row.user_id,
        fullName: profile?.full_name ?? null,
        email: profile?.email ?? '',
        role: row.role,
        joinedAt: row.created_at,
      };
    });
  }

  async findMemberById(
    organizationId: string,
    memberId: string,
  ): Promise<OrganizationMemberRecord | null> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('organization_members')
      .select(
        'id, organization_id, user_id, role, created_at, profiles ( full_name, email )',
      )
      .eq('organization_id', organizationId)
      .eq('id', memberId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    const profile = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;
    return {
      id: data.id,
      organizationId: data.organization_id,
      userId: data.user_id,
      fullName: profile?.full_name ?? null,
      email: profile?.email ?? '',
      role: data.role,
      joinedAt: data.created_at,
    };
  }

  async updateMemberRole(
    organizationId: string,
    memberId: string,
    role: 'admin' | 'member',
  ): Promise<OrganizationMemberRecord> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('organization_members')
      .update({ role })
      .eq('organization_id', organizationId)
      .eq('id', memberId)
      .select(
        'id, organization_id, user_id, role, created_at, profiles ( full_name, email )',
      )
      .single();

    if (error) throw new Error(error.message);

    const profile = Array.isArray(data.profiles) ? data.profiles[0] : data.profiles;
    return {
      id: data.id,
      organizationId: data.organization_id,
      userId: data.user_id,
      fullName: profile?.full_name ?? null,
      email: profile?.email ?? '',
      role: data.role,
      joinedAt: data.created_at,
    };
  }

  async removeMember(organizationId: string, memberId: string): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('organization_members')
      .delete()
      .eq('organization_id', organizationId)
      .eq('id', memberId);

    if (error) throw new Error(error.message);
  }

  async listInvitations(organizationId: string): Promise<OrganizationInvitationRecord[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('organization_invitations')
      .select(
        'id, organization_id, email, role, status, expires_at, last_sent_at, created_at',
      )
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return (data ?? []).map((row) => ({
      id: row.id,
      organizationId: row.organization_id,
      email: row.email,
      role: row.role,
      status: row.status,
      expiresAt: row.expires_at,
      lastSentAt: row.last_sent_at,
      createdAt: row.created_at,
    }));
  }

  async createInvitation(params: {
    organizationId: string;
    email: string;
    role: 'admin' | 'member';
    tokenHash: string;
    invitedBy: string;
    expiresAt: string;
  }): Promise<OrganizationInvitationRecord> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('organization_invitations')
      .insert({
        organization_id: params.organizationId,
        email: params.email.toLowerCase().trim(),
        role: params.role,
        status: 'pending',
        token_hash: params.tokenHash,
        invited_by: params.invitedBy,
        expires_at: params.expiresAt,
      })
      .select(
        'id, organization_id, email, role, status, expires_at, last_sent_at, created_at',
      )
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      organizationId: data.organization_id,
      email: data.email,
      role: data.role,
      status: data.status,
      expiresAt: data.expires_at,
      lastSentAt: data.last_sent_at,
      createdAt: data.created_at,
    };
  }

  async resendInvitation(params: {
    organizationId: string;
    invitationId: string;
    tokenHash: string;
    expiresAt: string;
  }): Promise<OrganizationInvitationRecord> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('organization_invitations')
      .update({
        token_hash: params.tokenHash,
        expires_at: params.expiresAt,
        status: 'pending',
        last_sent_at: new Date().toISOString(),
      })
      .eq('organization_id', params.organizationId)
      .eq('id', params.invitationId)
      .select(
        'id, organization_id, email, role, status, expires_at, last_sent_at, created_at',
      )
      .single();

    if (error) throw new Error(error.message);

    return {
      id: data.id,
      organizationId: data.organization_id,
      email: data.email,
      role: data.role,
      status: data.status,
      expiresAt: data.expires_at,
      lastSentAt: data.last_sent_at,
      createdAt: data.created_at,
    };
  }

  async revokeInvitation(organizationId: string, invitationId: string): Promise<void> {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase
      .from('organization_invitations')
      .update({
        status: 'revoked',
        revoked_at: new Date().toISOString(),
      })
      .eq('organization_id', organizationId)
      .eq('id', invitationId)
      .eq('status', 'pending');

    if (error) throw new Error(error.message);
  }

  async acceptInvitation(tokenHash: string): Promise<{ organizationId: string }> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc('accept_organization_invitation', {
      raw_token_hash: tokenHash,
    });

    if (error) throw new Error(error.message);
    return { organizationId: data.organization_id };
  }
}
