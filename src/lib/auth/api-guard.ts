import { NextResponse } from 'next/server';
import {
  getServerAuthContext,
  type OrganizationMembershipSummary,
  type UserProfileSummary,
} from '@/lib/auth/session';
import { OrganizationAuthorizationError } from '@/services/organizations/organization.service';

export interface AuthenticatedApiContext {
  user: UserProfileSummary;
  memberships: OrganizationMembershipSummary[];
  activeOrganization: OrganizationMembershipSummary | null;
}

export async function requireApiAuth(): Promise<
  { ok: true; context: AuthenticatedApiContext } | { ok: false; response: NextResponse }
> {
  const auth = await getServerAuthContext();

  if (!auth.configured) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: {
            code: 'SUPABASE_NOT_CONFIGURED',
            message:
              'Supabase authentication is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local.',
          },
        },
        { status: 503 },
      ),
    };
  }

  if (!auth.user) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Authentication required.',
          },
        },
        { status: 401 },
      ),
    };
  }

  return {
    ok: true,
    context: {
      user: auth.user,
      memberships: auth.memberships,
      activeOrganization: auth.activeOrganization,
    },
  };
}

export async function requireActiveOrgApiAuth(): Promise<
  | {
      ok: true;
      user: UserProfileSummary;
      activeOrganization: OrganizationMembershipSummary;
    }
  | { ok: false; response: NextResponse }
> {
  const authResult = await requireApiAuth();
  if (!authResult.ok) return authResult;

  const { user, activeOrganization } = authResult.context;
  if (!activeOrganization) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: {
            code: 'NO_ACTIVE_ORGANIZATION',
            message: 'Complete organization onboarding before performing this action.',
          },
        },
        { status: 403 },
      ),
    };
  }

  return { ok: true, user, activeOrganization };
}

export function handleOrganizationApiError(error: unknown): NextResponse {
  if (error instanceof OrganizationAuthorizationError) {
    return NextResponse.json(
      {
        error: {
          code: 'ORGANIZATION_ERROR',
          message: error.message,
        },
      },
      { status: error.statusCode },
    );
  }

  const message =
    error instanceof Error ? error.message : 'Unexpected organization operation failure.';
  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_ERROR',
        message,
      },
    },
    { status: 500 },
  );
}
