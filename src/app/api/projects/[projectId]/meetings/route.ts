import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleMeetingApiError } from '@/lib/utils/meeting-api';
import {
  createMeetingBodySchema,
  meetingListQuerySchema,
  projectMeetingParamsSchema,
} from '@/lib/validations/meeting';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { MeetingService } from '@/services/meetings/meeting.service';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsedParams = projectMeetingParamsSchema.safeParse(params);
  if (!parsedParams.success) {
    return validationErrorResponse(parsedParams.error);
  }

  const sp = request.nextUrl.searchParams;
  const parsedQuery = meetingListQuerySchema.safeParse({
    search: sp.get('search') ?? undefined,
    processingStatus: sp.get('processingStatus') ?? undefined,
    dateFrom: sp.get('dateFrom') ?? undefined,
    dateTo: sp.get('dateTo') ?? undefined,
    sort: sp.get('sort') ?? undefined,
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
  });

  if (!parsedQuery.success) {
    return validationErrorResponse(parsedQuery.error);
  }

  try {
    const service = new MeetingService(new SupabaseMeetingRepository());
    const result = await service.listProjectMeetings(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedParams.data.projectId,
      parsedQuery.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleMeetingApiError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsedParams = projectMeetingParamsSchema.safeParse(params);
  if (!parsedParams.success) {
    return validationErrorResponse(parsedParams.error);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } },
      { status: 400 },
    );
  }

  const parsedBody = createMeetingBodySchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  try {
    const service = new MeetingService(new SupabaseMeetingRepository());
    const meeting = await service.createMeeting(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedParams.data.projectId,
      parsedBody.data,
    );
    return NextResponse.json({ meeting }, { status: 201 });
  } catch (error) {
    return handleMeetingApiError(error);
  }
}
