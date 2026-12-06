import { NextResponse, type NextRequest } from 'next/server';
import { requireApiAuth } from '@/lib/auth/api-guard';
import { ACTIVE_ORG_COOKIE } from '@/lib/auth/session';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { switchOrganizationSchema } from '@/lib/validations/organization';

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

  const parsed = switchOrganizationSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  const target = auth.context.memberships.find(
    (m) => m.organizationId === parsed.data.organizationId,
  );
  if (!target) {
    return NextResponse.json(
      {
        error: {
          code: 'FORBIDDEN',
          message: 'You do not belong to the requested organization.',
        },
      },
      { status: 403 },
    );
  }

  const response = NextResponse.json({ activeOrganization: target });
  response.cookies.set(ACTIVE_ORG_COOKIE, target.organizationId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
