import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleRequirementApiError } from '@/lib/utils/requirement-api';
import { projectIdParamSchema } from '@/lib/validations/project';
import { requirementListQuerySchema } from '@/lib/validations/requirement';
import { SupabaseRequirementRepository } from '@/repositories/requirements/requirement.repository';
import { RequirementService } from '@/services/requirements/requirement.service';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsedParams = projectIdParamSchema.safeParse(params);
  if (!parsedParams.success) {
    return validationErrorResponse(parsedParams.error);
  }

  const sp = request.nextUrl.searchParams;
  const parsedQuery = requirementListQuerySchema.safeParse({
    search: sp.get('search') ?? undefined,
    category: sp.get('category') ?? undefined,
    reviewStatus: sp.get('reviewStatus') ?? undefined,
    extractionStatus: sp.get('extractionStatus') ?? undefined,
    meetingId: sp.get('meetingId') ?? undefined,
    sortBy: sp.get('sortBy') ?? undefined,
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
  });

  if (!parsedQuery.success) {
    return validationErrorResponse(parsedQuery.error);
  }

  try {
    const service = new RequirementService(new SupabaseRequirementRepository());
    const result = await service.listProjectRequirements(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedParams.data.projectId,
      parsedQuery.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleRequirementApiError(error);
  }
}
