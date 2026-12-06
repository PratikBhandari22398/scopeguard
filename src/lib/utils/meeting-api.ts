import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { MeetingAuthorizationError } from '@/services/meetings/meeting.service';

export function handleMeetingApiError(error: unknown): NextResponse {
  if (error instanceof MeetingAuthorizationError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
        },
        ...(error.meeting ? { meeting: error.meeting } : {}),
        ...(error.source ? { source: error.source } : {}),
      },
      { status: error.statusCode },
    );
  }

  if (error instanceof ZodError) {
    return validationErrorResponse(error);
  }

  const message =
    error instanceof Error ? error.message : 'Unexpected meeting operation failure.';
  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_ERROR',
        message,
      },
    },
    { status: 500 },
  );
}
