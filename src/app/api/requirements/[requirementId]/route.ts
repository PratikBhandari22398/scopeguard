import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleRequirementApiError } from '@/lib/utils/requirement-api';
import {
  requirementIdParamSchema,
  updateRequirementSchema,
} from '@/lib/validations/requirement';
import { SupabaseRequirementRepository } from '@/repositories/requirements/requirement.repository';
import { RequirementService } from '@/services/requirements/requirement.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ requirementId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsedParams = requirementIdParamSchema.safeParse(params);
  if (!parsedParams.success) {
    return validationErrorResponse(parsedParams.error);
  }

  try {
    const service = new RequirementService(new SupabaseRequirementRepository());
    const requirement = await service.getRequirementDetail(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedParams.data.requirementId,
    );
    return NextResponse.json({ requirement });
  } catch (error) {
    return handleRequirementApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ requirementId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsedParams = requirementIdParamSchema.safeParse(params);
  if (!parsedParams.success) {
    return validationErrorResponse(parsedParams.error);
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

  const parsedBody = updateRequirementSchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  try {
    const service = new RequirementService(new SupabaseRequirementRepository());
    const requirement = await service.updateRequirement(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedParams.data.requirementId,
      parsedBody.data,
    );
    return NextResponse.json({ requirement });
  } catch (error) {
    return handleRequirementApiError(error);
  }
}
