import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleDomainApiError } from '@/lib/utils/domain-api';
import { uuidSchema } from '@/lib/validations/project';
import { scopeChangeListQuerySchema } from '@/lib/validations/scope';
import { ScopeService } from '@/services/scope/scope.service';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const { projectId } = await context.params;
  const parsedId = uuidSchema.safeParse(projectId);
  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error);
  }

  const sp = request.nextUrl.searchParams;
  const parsedQuery = scopeChangeListQuerySchema.safeParse({
    projectId: parsedId.data,
    reviewStatus: sp.get('reviewStatus') ?? undefined,
    classification: sp.get('classification') ?? undefined,
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
  });

  if (!parsedQuery.success) {
    return validationErrorResponse(parsedQuery.error);
  }

  try {
    const service = new ScopeService();
    const result = await service.listScopeChanges(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedQuery.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleDomainApiError(error, 'Failed to load project scope changes.');
  }
}
