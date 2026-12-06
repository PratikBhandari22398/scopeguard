import { NextResponse, type NextRequest } from 'next/server';
import { uploadMeetingTranscriptSchema } from '@/lib/validations/meeting';
import {
  notImplementedResponse,
  validationErrorResponse,
} from '@/lib/utils/api-response';

export async function POST(request: NextRequest) {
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

  return notImplementedResponse({
    endpoint: 'POST /api/meetings/upload',
    plannedPhase: 'Phase 3: Meeting Intelligence',
    message:
      'Transcript upload validated, but Supabase Storage and async processing pipeline are not connected yet.',
  });
}
