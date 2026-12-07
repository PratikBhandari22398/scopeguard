import { NextResponse, type NextRequest } from 'next/server';
import { handleOrganizationApiError, requireApiAuth } from '@/lib/auth/api-guard';
import { ACTIVE_ORG_COOKIE } from '@/lib/auth/session';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { createOrganizationSchema } from '@/lib/validations/organization';
import { SupabaseOrganizationRepository } from '@/repositories/organizations/organization.repository';
import { OrganizationService } from '@/services/organizations/organization.service';

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  return NextResponse.json({
    organizations: auth.context.memberships,
    activeOrganizationId: auth.context.activeOrganization?.organizationId ?? null,
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } },
      { status: 400 },
    );
  }

  const parsed = createOrganizationSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  try {
    const service = new OrganizationService(new SupabaseOrganizationRepository());
    const { organization, recovered } = await service.createOrRecoverWorkspace(
      auth.context.user.id,
      parsed.data,
    );

    const response = NextResponse.json(
      { organization, recovered },
      { status: recovered ? 200 : 201 },
    );
    response.cookies.set(ACTIVE_ORG_COOKIE, organization.id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 30,
    });
    return response;
  } catch (error) {
    return handleOrganizationApiError(error);
  }
}
