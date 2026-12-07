import { cookies } from 'next/headers';
import { getEnvReadiness } from '@/lib/security/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { OrgMemberRole } from '@/types/database';

export const ACTIVE_ORG_COOKIE = 'sg_active_org';

export interface UserProfileSummary {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface OrganizationMembershipSummary {
  organizationId: string;
  name: string;
  slug: string;
  organizationType: string | null;
  companySize: string | null;
  workspacePurpose: string | null;
  role: OrgMemberRole;
  joinedAt: string;
}

export interface MembershipLookupError {
  code: string;
  message: string;
}

export interface ServerAuthContext {
  configured: boolean;
  user: UserProfileSummary | null;
  memberships: OrganizationMembershipSummary[];
  activeOrganization: OrganizationMembershipSummary | null;
  membershipLookupError?: MembershipLookupError | null;
}

/**
 * Resolves the user's active organization strictly from verified server-side
 * memberships. Never trusts a cookie/client ID unless the user belongs to it.
 */
export function selectActiveMembership(
  memberships: OrganizationMembershipSummary[],
  preferredOrgId: string | null | undefined,
): OrganizationMembershipSummary | null {
  if (memberships.length === 0) return null;
  if (preferredOrgId) {
    const match = memberships.find((m) => m.organizationId === preferredOrgId);
    if (match) return match;
  }
  return memberships[0] ?? null;
}

export async function getServerAuthContext(): Promise<ServerAuthContext> {
  const readiness = getEnvReadiness();
  if (!readiness.supabaseConfigured) {
    return {
      configured: false,
      user: null,
      memberships: [],
      activeOrganization: null,
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser) {
    return {
      configured: true,
      user: null,
      memberships: [],
      activeOrganization: null,
    };
  }

  const { data: profileRow } = await supabase
    .from('profiles')
    .select('id, email, full_name, avatar_url, created_at')
    .eq('id', authUser.id)
    .maybeSingle();

  const userProfile: UserProfileSummary = {
    id: authUser.id,
    email: profileRow?.email || authUser.email || '',
    fullName:
      profileRow?.full_name ??
      (typeof authUser.user_metadata?.full_name === 'string'
        ? authUser.user_metadata.full_name
        : null),
    avatarUrl: profileRow?.avatar_url ?? null,
    createdAt: profileRow?.created_at ?? authUser.created_at,
  };

  const { data: memberRows, error: memberError } = await supabase
    .from('organization_members')
    .select(
      'organization_id, role, created_at, organizations ( id, name, slug, organization_type, company_size, workspace_purpose )',
    )
    .eq('user_id', authUser.id)
    .order('created_at', { ascending: true });

  let membershipLookupError: MembershipLookupError | null = null;
  if (memberError) {
    console.error('[ScopeGuard Auth] Failed to load organization memberships:', {
      code: memberError.code,
      message: memberError.message,
    });
    membershipLookupError = {
      code: memberError.code || 'MEMBERSHIP_LOOKUP_FAILED',
      message: memberError.message,
    };
  }

  const memberships: OrganizationMembershipSummary[] = [];
  const missingOrgIds: string[] = [];

  for (const row of memberRows ?? []) {
    const org = Array.isArray(row.organizations)
      ? row.organizations[0]
      : row.organizations;
    if (!org) {
      missingOrgIds.push(row.organization_id);
      continue;
    }
    memberships.push({
      organizationId: org.id,
      name: org.name,
      slug: org.slug,
      organizationType: org.organization_type,
      companySize: org.company_size,
      workspacePurpose: org.workspace_purpose,
      role: row.role,
      joinedAt: row.created_at,
    });
  }

  if (!membershipLookupError && missingOrgIds.length > 0 && memberRows) {
    const { data: fallbackOrgs, error: fallbackOrgError } = await supabase
      .from('organizations')
      .select('id, name, slug, organization_type, company_size, workspace_purpose')
      .in('id', missingOrgIds);

    if (fallbackOrgError) {
      console.error('[ScopeGuard Auth] Failed to load organizations for memberships:', {
        code: fallbackOrgError.code,
        message: fallbackOrgError.message,
      });
      membershipLookupError = {
        code: fallbackOrgError.code || 'ORGANIZATION_LOOKUP_FAILED',
        message: fallbackOrgError.message,
      };
    } else {
      const orgMap = new Map((fallbackOrgs ?? []).map((o) => [o.id, o]));
      for (const row of memberRows) {
        if (memberships.some((m) => m.organizationId === row.organization_id)) continue;
        const org = orgMap.get(row.organization_id);
        if (!org) continue;
        memberships.push({
          organizationId: org.id,
          name: org.name,
          slug: org.slug,
          organizationType: org.organization_type,
          companySize: org.company_size,
          workspacePurpose: org.workspace_purpose,
          role: row.role,
          joinedAt: row.created_at,
        });
      }
      if (memberships.length === 0) {
        membershipLookupError = {
          code: 'ORGANIZATION_NOT_VISIBLE',
          message:
            'Organization membership exists, but the organization record is not readable under current database permissions.',
        };
      }
    }
  }

  const cookieStore = await cookies();
  const preferredOrgId = cookieStore.get(ACTIVE_ORG_COOKIE)?.value;
  const activeOrganization = selectActiveMembership(memberships, preferredOrgId);

  return {
    configured: true,
    user: userProfile,
    memberships,
    activeOrganization,
    membershipLookupError,
  };
}
