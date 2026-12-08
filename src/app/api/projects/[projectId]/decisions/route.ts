import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleDomainApiError } from '@/lib/utils/domain-api';
import {
  createDecisionSchema,
  decisionListQuerySchema,
} from '@/lib/validations/decision';
import { uuidSchema } from '@/lib/validations/project';
import { DecisionService } from '@/services/decisions/decision.service';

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
  const parsedQuery = decisionListQuerySchema.safeParse({
    projectId: parsedId.data,
    lifecycleStatus: sp.get('lifecycleStatus') ?? undefined,
    search: sp.get('search') ?? undefined,
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
  });

  if (!parsedQuery.success) {
    return validationErrorResponse(parsedQuery.error);
  }

  try {
    const service = new DecisionService();
    const result = await service.listDecisions(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedQuery.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleDomainApiError(error, 'Failed to list project decisions.');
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
  const parsedBody = createDecisionSchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  try {
    const service = new DecisionService();
    const decision = await service.createDecision(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedId.data,
      parsedBody.data,
    );
    return NextResponse.json({ decision }, { status: 201 });
  } catch (error) {
    return handleDomainApiError(error, 'Failed to create decision.');
  }
}
