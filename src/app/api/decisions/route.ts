import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleDomainApiError } from '@/lib/utils/domain-api';
import { decisionListQuerySchema } from '@/lib/validations/decision';
import { DecisionService } from '@/services/decisions/decision.service';

export async function GET(request: NextRequest) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const parsed = decisionListQuerySchema.safeParse({
    projectId: sp.get('projectId') ?? undefined,
    lifecycleStatus: sp.get('lifecycleStatus') ?? undefined,
    search: sp.get('search') ?? undefined,
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
  });

  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  try {
    const service = new DecisionService();
    const result = await service.listDecisions(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsed.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleDomainApiError(error, 'Failed to list decisions.');
  }
}
