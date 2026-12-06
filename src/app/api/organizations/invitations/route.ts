import { NextResponse, type NextRequest } from 'next/server';
import {
  handleOrganizationApiError,
  requireActiveOrgApiAuth,
} from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { inviteMemberSchema } from '@/lib/validations/organization';
import { SupabaseOrganizationRepository } from '@/repositories/organizations/organization.repository';
import { OrganizationService } from '@/services/organizations/organization.service';

export async function GET() {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  try {
    const service = new OrganizationService(new SupabaseOrganizationRepository());
    const { invitations } = await service.listTeamData(
      auth.activeOrganization.organizationId,
      auth.activeOrganization.role,
    );
    return NextResponse.json({ invitations });
  } catch (error) {
    return handleOrganizationApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireActiveOrgApiAuth();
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

  const parsed = inviteMemberSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  try {
    const service = new OrganizationService(new SupabaseOrganizationRepository());
    const result = await service.inviteMember({
      organizationId: auth.activeOrganization.organizationId,
      actorUserId: auth.user.id,
      actorRole: auth.activeOrganization.role,
      input: parsed.data,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleOrganizationApiError(error);
  }
}
