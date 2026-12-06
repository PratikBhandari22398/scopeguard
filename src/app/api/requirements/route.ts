import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleRequirementApiError } from '@/lib/utils/requirement-api';
import { requirementListQuerySchema } from '@/lib/validations/requirement';
import { SupabaseRequirementRepository } from '@/repositories/requirements/requirement.repository';
import { RequirementService } from '@/services/requirements/requirement.service';

export async function GET(request: NextRequest) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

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
    const result = await service.listOrganizationRequirements(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedQuery.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleRequirementApiError(error);
  }
}
