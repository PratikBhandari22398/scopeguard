import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleDomainApiError } from '@/lib/utils/domain-api';
import { extractDecisionsSchema } from '@/lib/validations/decision';
import { uuidSchema } from '@/lib/validations/project';
import { DecisionService } from '@/services/decisions/decision.service';

export async function POST(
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

  const body = await request.json().catch(() => ({}));
  const parsedBody = extractDecisionsSchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  try {
    const service = new DecisionService();
    const result = await service.extractDecisions(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedId.data,
      parsedBody.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleDomainApiError(error, 'Failed to extract decisions.');
  }
}
