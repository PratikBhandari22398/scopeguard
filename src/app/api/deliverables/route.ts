import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleDomainApiError } from '@/lib/utils/domain-api';
import { deliverableListQuerySchema } from '@/lib/validations/deliverable';
import { DeliverableService } from '@/services/deliverables/deliverable.service';

export async function GET(request: NextRequest) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const parsed = deliverableListQuerySchema.safeParse({
    projectId: sp.get('projectId') ?? undefined,
    status: sp.get('status') ?? undefined,
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
  });

  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  try {
    const service = new DeliverableService();
    const result = await service.listDeliverables(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsed.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleDomainApiError(error, 'Failed to list deliverables.');
  }
}
