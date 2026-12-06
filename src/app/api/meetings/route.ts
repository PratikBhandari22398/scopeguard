import { NextResponse, type NextRequest } from 'next/server';
import { createMeetingSchema } from '@/lib/validations/meeting';
import {
  notImplementedResponse,
  validationErrorResponse,
} from '@/lib/utils/api-response';

export async function GET() {
  return notImplementedResponse({
    endpoint: 'GET /api/meetings',
    plannedPhase: 'Phase 3: Meeting Intelligence',
    message: 'Meeting listing requires Supabase persistence (Phase 3).',
  });
}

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

  const parsed = createMeetingSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  return notImplementedResponse({
    endpoint: 'POST /api/meetings',
    plannedPhase: 'Phase 3: Meeting Intelligence',
    message: 'Meeting payload validated, but Supabase persistence is not connected yet.',
  });
}
