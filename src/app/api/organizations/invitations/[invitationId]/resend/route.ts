import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import {
  handleOrganizationApiError,
  requireActiveOrgApiAuth,
} from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { SupabaseOrganizationRepository } from '@/repositories/organizations/organization.repository';
import { OrganizationService } from '@/services/organizations/organization.service';

const invitationIdSchema = z.object({
  invitationId: z.string().uuid('invitationId must be a valid UUID.'),
});

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ invitationId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsedParam = invitationIdSchema.safeParse(params);
  if (!parsedParam.success) {
    return validationErrorResponse(parsedParam.error);
  }

  try {
    const service = new OrganizationService(new SupabaseOrganizationRepository());
    const result = await service.resendInvitation({
      organizationId: auth.activeOrganization.organizationId,
      actorRole: auth.activeOrganization.role,
      invitationId: parsedParam.data.invitationId,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleOrganizationApiError(error);
  }
}
