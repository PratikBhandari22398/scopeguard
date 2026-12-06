import { NextResponse, type NextRequest } from 'next/server';
import { analyzeScopeRequestSchema } from '@/lib/validations/ai';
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

  const parsed = analyzeScopeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  return notImplementedResponse({
    endpoint: 'POST /api/ai/analyze-scope',
    plannedPhase: 'Phase 6: Scope Intelligence',
    message:
      'Scope analysis request validated. Live baseline comparison via OpenRouter is scaffolded for Phase 6.',
  });
}
