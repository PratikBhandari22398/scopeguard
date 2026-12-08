import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleDomainApiError } from '@/lib/utils/domain-api';
import { updateDecisionSchema } from '@/lib/validations/decision';
import { uuidSchema } from '@/lib/validations/project';
import { DecisionService } from '@/services/decisions/decision.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ decisionId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const { decisionId } = await context.params;
  const parsedId = uuidSchema.safeParse(decisionId);
  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error);
  }

  try {
    const service = new DecisionService();
    const decision = await service.getDecision(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedId.data,
    );
    return NextResponse.json({ decision });
  } catch (error) {
    return handleDomainApiError(error, 'Failed to load decision.');
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ decisionId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const { decisionId } = await context.params;
  const parsedId = uuidSchema.safeParse(decisionId);
  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error);
  }

  const body = await request.json().catch(() => null);
  const parsedBody = updateDecisionSchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  try {
    const service = new DecisionService();
    const decision = await service.updateDecision(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedId.data,
      parsedBody.data,
    );
    return NextResponse.json({ decision });
  } catch (error) {
    return handleDomainApiError(error, 'Failed to update decision.');
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ decisionId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const { decisionId } = await context.params;
  const parsedId = uuidSchema.safeParse(decisionId);
  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error);
  }

  try {
    const service = new DecisionService();
    await service.deleteDecision(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedId.data,
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleDomainApiError(error, 'Failed to delete decision.');
  }
}
