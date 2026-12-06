import { NextResponse, type NextRequest } from 'next/server';
import { projectIdParamSchema, updateProjectSchema } from '@/lib/validations/project';
import {
  notImplementedResponse,
  validationErrorResponse,
} from '@/lib/utils/api-response';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const params = await context.params;
  const parsedParam = projectIdParamSchema.safeParse(params);
  if (!parsedParam.success) {
    return validationErrorResponse(parsedParam.error);
  }

  return notImplementedResponse({
    endpoint: 'GET /api/projects/[projectId]',
    plannedPhase: 'Phase 2: Project Management',
    message: 'Project lookup requires Supabase database connection (Phase 2).',
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const params = await context.params;
  const parsedParam = projectIdParamSchema.safeParse(params);
  if (!parsedParam.success) {
    return validationErrorResponse(parsedParam.error);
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

  const parsedBody = updateProjectSchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  return notImplementedResponse({
    endpoint: 'PATCH /api/projects/[projectId]',
    plannedPhase: 'Phase 2: Project Management',
    message:
      'Project update payload validated, but Supabase persistence is not connected yet.',
  });
}
