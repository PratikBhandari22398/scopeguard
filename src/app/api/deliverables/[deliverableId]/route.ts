import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleDomainApiError } from '@/lib/utils/domain-api';
import { updateDeliverableSchema } from '@/lib/validations/deliverable';
import { uuidSchema } from '@/lib/validations/project';
import { DeliverableService } from '@/services/deliverables/deliverable.service';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ deliverableId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const { deliverableId } = await context.params;
  const parsedId = uuidSchema.safeParse(deliverableId);
  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error);
  }

  const body = await request.json().catch(() => null);
  const parsedBody = updateDeliverableSchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  try {
    const service = new DeliverableService();
    const deliverable = await service.updateDeliverable(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedId.data,
      parsedBody.data,
    );
    return NextResponse.json({ deliverable });
  } catch (error) {
    return handleDomainApiError(error, 'Failed to update deliverable.');
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ deliverableId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const { deliverableId } = await context.params;
  const parsedId = uuidSchema.safeParse(deliverableId);
  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error);
  }

  try {
    const service = new DeliverableService();
    await service.deleteDeliverable(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedId.data,
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleDomainApiError(error, 'Failed to delete deliverable.');
  }
}
