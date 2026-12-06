import { NextResponse, type NextRequest } from 'next/server';
import { createProjectSchema } from '@/lib/validations/project';
import {
  notImplementedResponse,
  validationErrorResponse,
} from '@/lib/utils/api-response';

export async function GET() {
  return notImplementedResponse({
    endpoint: 'GET /api/projects',
    plannedPhase: 'Phase 2: Project Management',
    message:
      'Project listing requires authenticated Supabase organization context (Phase 2). Use demo data in UI preview mode.',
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

  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  return notImplementedResponse({
    endpoint: 'POST /api/projects',
    plannedPhase: 'Phase 2: Project Management',
    message:
      'Project creation payload validated successfully, but Supabase persistence is not connected yet.',
  });
}
