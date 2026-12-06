import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import {
  handleOrganizationApiError,
  requireActiveOrgApiAuth,
} from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { updateMemberRoleSchema } from '@/lib/validations/organization';
import { SupabaseOrganizationRepository } from '@/repositories/organizations/organization.repository';
import { OrganizationService } from '@/services/organizations/organization.service';

const memberIdSchema = z.object({
  memberId: z.string().uuid('memberId must be a valid UUID.'),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ memberId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsedParam = memberIdSchema.safeParse(params);
  if (!parsedParam.success) {
    return validationErrorResponse(parsedParam.error);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } },
      { status: 400 },
    );
  }

  const parsedBody = updateMemberRoleSchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  try {
    const service = new OrganizationService(new SupabaseOrganizationRepository());
    const member = await service.changeMemberRole({
      organizationId: auth.activeOrganization.organizationId,
      actorUserId: auth.user.id,
      actorRole: auth.activeOrganization.role,
      memberId: parsedParam.data.memberId,
      input: parsedBody.data,
    });
    return NextResponse.json({ member });
  } catch (error) {
    return handleOrganizationApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ memberId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsedParam = memberIdSchema.safeParse(params);
  if (!parsedParam.success) {
    return validationErrorResponse(parsedParam.error);
  }

  try {
    const service = new OrganizationService(new SupabaseOrganizationRepository());
    await service.removeMember({
      organizationId: auth.activeOrganization.organizationId,
      actorUserId: auth.user.id,
      actorRole: auth.activeOrganization.role,
      memberId: parsedParam.data.memberId,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleOrganizationApiError(error);
  }
}
