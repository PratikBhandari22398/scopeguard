import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { extractRequirementsRequestSchema } from '@/lib/validations/ai';
import {
  notImplementedResponse,
  validationErrorResponse,
} from '@/lib/utils/api-response';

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

  const parsed = extractRequirementsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  return notImplementedResponse({
    endpoint: 'POST /api/ai/extract-requirements',
    plannedPhase: 'Phase 4: Requirement Intelligence',
    message:
      'Extraction request validated. Live OpenRouter extraction is scaffolded and disabled until Phase 3/4 activation.',
  });
}
