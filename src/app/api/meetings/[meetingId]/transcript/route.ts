import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleMeetingApiError } from '@/lib/utils/meeting-api';
import {
  ingestMeetingTranscriptSchema,
  meetingIdParamSchema,
} from '@/lib/validations/meeting';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { MeetingService } from '@/services/meetings/meeting.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ meetingId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsedParams = meetingIdParamSchema.safeParse(params);
  if (!parsedParams.success) {
    return validationErrorResponse(parsedParams.error);
  }

  try {
    const service = new MeetingService(new SupabaseMeetingRepository());
    const transcript = await service.getTranscript(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedParams.data.meetingId,
    );
    return NextResponse.json({ transcript });
  } catch (error) {
    return handleMeetingApiError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ meetingId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsedParams = meetingIdParamSchema.safeParse(params);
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

  const parsedBody = ingestMeetingTranscriptSchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  try {
    const service = new MeetingService(new SupabaseMeetingRepository());
    const actor = {
      userId: auth.user.id,
      organizationId: auth.activeOrganization.organizationId,
      organizationRole: auth.activeOrganization.role,
    };

    if (parsedBody.data.action === 'retry') {
      const result = await service.retrySourceProcessing(
        actor,
        parsedParams.data.meetingId,
        parsedBody.data.sourceId,
      );
      return NextResponse.json(result);
    }

    const meeting = await service.ingestPastedTranscript(
      actor,
      parsedParams.data.meetingId,
      {
        transcriptText: parsedBody.data.transcriptText,
        sourceLabel: parsedBody.data.sourceLabel,
      },
    );
    return NextResponse.json({ meeting });
  } catch (error) {
    return handleMeetingApiError(error);
  }
}
