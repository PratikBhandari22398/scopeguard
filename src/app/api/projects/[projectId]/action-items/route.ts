import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleDomainApiError } from '@/lib/utils/domain-api';
import {
  actionItemListQuerySchema,
  createActionItemSchema,
} from '@/lib/validations/action-item';
import { uuidSchema } from '@/lib/validations/project';
import { ActionItemService } from '@/services/action-items/action-item.service';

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
  const parsedQuery = actionItemListQuerySchema.safeParse({
    projectId: parsedId.data,
    status: sp.get('status') ?? undefined,
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
  });

  if (!parsedQuery.success) {
    return validationErrorResponse(parsedQuery.error);
  }

  try {
    const service = new ActionItemService();
    const result = await service.listActionItems(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedQuery.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleDomainApiError(error, 'Failed to list project action items.');
  }
}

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

  const body = await request.json().catch(() => null);
  const parsedBody = createActionItemSchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  try {
    const service = new ActionItemService();
    const actionItem = await service.createActionItem(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedId.data,
      parsedBody.data,
    );
    return NextResponse.json({ actionItem }, { status: 201 });
  } catch (error) {
    return handleDomainApiError(error, 'Failed to create action item.');
  }
}
