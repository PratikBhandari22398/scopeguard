import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleDomainApiError } from '@/lib/utils/domain-api';
import { scopeChangeListQuerySchema } from '@/lib/validations/scope';
import { ScopeService } from '@/services/scope/scope.service';

export async function GET(request: NextRequest) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const parsed = scopeChangeListQuerySchema.safeParse({
    projectId: sp.get('projectId') ?? undefined,
    reviewStatus: sp.get('reviewStatus') ?? undefined,
    classification: sp.get('classification') ?? undefined,
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
  });

  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  try {
    const service = new ScopeService();
    const result = await service.listScopeChanges(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsed.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleDomainApiError(error, 'Failed to list scope changes.');
  }
}
