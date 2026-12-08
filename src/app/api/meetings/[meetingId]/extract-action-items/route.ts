import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleDomainApiError } from '@/lib/utils/domain-api';
import { uuidSchema } from '@/lib/validations/project';
import { ActionItemService } from '@/services/action-items/action-item.service';

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ meetingId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const { meetingId } = await context.params;
  const parsedId = uuidSchema.safeParse(meetingId);
  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error);
  }

  try {
    const service = new ActionItemService();
    const result = await service.extractFromMeeting(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedId.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleDomainApiError(error, 'Failed to extract action items.');
  }
}
