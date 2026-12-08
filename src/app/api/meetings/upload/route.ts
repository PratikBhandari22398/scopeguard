import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleMeetingApiError } from '@/lib/utils/meeting-api';
import { uploadMeetingTranscriptSchema } from '@/lib/validations/meeting';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { MeetingService } from '@/services/meetings/meeting.service';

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

  const parsed = uploadMeetingTranscriptSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  try {
    const service = new MeetingService(new SupabaseMeetingRepository());
    const meeting = await service.createMeeting(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsed.data.projectId,
      {
        title: parsed.data.meetingTitle,
        sourceType: 'manual_transcript',
        participants: parsed.data.participants,
        transcriptText: parsed.data.transcriptText,
      },
    );
    return NextResponse.json({ meeting }, { status: 201 });
  } catch (error) {
    return handleMeetingApiError(error);
  }
}
