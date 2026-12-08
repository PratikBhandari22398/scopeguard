import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleMeetingApiError } from '@/lib/utils/meeting-api';
import {
  createMeetingBodySchema,
  meetingListQuerySchema,
} from '@/lib/validations/meeting';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { MeetingService } from '@/services/meetings/meeting.service';
import { z } from 'zod';

const createOrgMeetingSchema = createMeetingBodySchema.extend({
  projectId: z.string().uuid('projectId must be a valid UUID.'),
});

export async function GET(request: NextRequest) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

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
    const result = await service.listOrganizationMeetings(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedQuery.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleMeetingApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } },
      { status: 400 },
    );
  }

  const parsed = createOrgMeetingSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  try {
    const { projectId, ...meetingInput } = parsed.data;
    const service = new MeetingService(new SupabaseMeetingRepository());
    const meeting = await service.createMeeting(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      projectId,
      meetingInput,
    );
    return NextResponse.json({ meeting }, { status: 201 });
  } catch (error) {
    return handleMeetingApiError(error);
  }
}
