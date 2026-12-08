import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleDomainApiError } from '@/lib/utils/domain-api';
import { uuidSchema } from '@/lib/validations/project';
import { reviewScopeChangeSchema } from '@/lib/validations/scope';
import { ScopeService } from '@/services/scope/scope.service';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ changeId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const { changeId } = await context.params;
  const parsedId = uuidSchema.safeParse(changeId);
  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error);
  }

  const body = await request.json().catch(() => null);
  const parsedBody = reviewScopeChangeSchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  try {
    const service = new ScopeService();
    const scopeChange = await service.reviewScopeChange(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedId.data,
      parsedBody.data,
    );
    return NextResponse.json({ scopeChange });
  } catch (error) {
    return handleDomainApiError(error, 'Failed to review scope change.');
  }
}
