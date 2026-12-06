import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { handleOrganizationApiError, requireApiAuth } from '@/lib/auth/api-guard';
import { ACTIVE_ORG_COOKIE } from '@/lib/auth/session';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { SupabaseOrganizationRepository } from '@/repositories/organizations/organization.repository';
import { OrganizationService } from '@/services/organizations/organization.service';

const acceptBodySchema = z.object({
  token: z.string().trim().min(32, 'Invitation token is invalid.'),
});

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

  const parsed = acceptBodySchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  try {
    const service = new OrganizationService(new SupabaseOrganizationRepository());
    const { organizationId } = await service.acceptInvitationToken(parsed.data.token);

    const response = NextResponse.json({ ok: true, organizationId });
    response.cookies.set(ACTIVE_ORG_COOKIE, organizationId, {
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
