import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleMeetingApiError } from '@/lib/utils/meeting-api';
import { meetingIdParamSchema } from '@/lib/validations/meeting';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { MeetingService } from '@/services/meetings/meeting.service';

const sourceIdQuerySchema = z.object({
  sourceId: z.string().uuid('sourceId must be a valid UUID.').optional(),
});

export async function GET(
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

  const parsedQuery = sourceIdQuerySchema.safeParse({
    sourceId: request.nextUrl.searchParams.get('sourceId') ?? undefined,
  });
  if (!parsedQuery.success) {
    return validationErrorResponse(parsedQuery.error);
  }

  try {
    const service = new MeetingService(new SupabaseMeetingRepository());
    const actor = {
      userId: auth.user.id,
      organizationId: auth.activeOrganization.organizationId,
      organizationRole: auth.activeOrganization.role,
    };

    if (parsedQuery.data.sourceId) {
      const download = await service.getAuthorizedSourceDownloadUrl(
        actor,
        parsedParams.data.meetingId,
        parsedQuery.data.sourceId,
      );
      return NextResponse.json(download);
    }

    const meeting = await service.getMeeting(actor, parsedParams.data.meetingId);
    return NextResponse.json({ sources: meeting.sources ?? [] });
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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: 'INVALID_FORM_DATA',
          message: 'Request must be submitted as multipart/form-data.',
        },
      },
      { status: 400 },
    );
  }

  const uploaded = formData.get('file');
  if (!(uploaded instanceof File)) {
    return NextResponse.json(
      {
        error: {
          code: 'MISSING_FILE',
          message: 'Attach a transcript, document, or audio file under field "file".',
        },
      },
      { status: 400 },
    );
  }

  try {
    const arrayBuffer = await uploaded.arrayBuffer();
    const service = new MeetingService(new SupabaseMeetingRepository());
    const result = await service.ingestUploadedSource(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedParams.data.meetingId,
      {
        filename: uploaded.name,
        mimeType: uploaded.type,
        size: uploaded.size,
        buffer: new Uint8Array(arrayBuffer),
      },
    );

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleMeetingApiError(error);
  }
}
