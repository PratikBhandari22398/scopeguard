import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import {
  assignProjectMemberSchema,
  projectIdParamSchema,
  removeProjectMemberSchema,
} from '@/lib/validations/project';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import {
  ProjectAuthorizationError,
  ProjectService,
} from '@/services/projects/project.service';

function handleProjectError(error: unknown): NextResponse {
  if (error instanceof ProjectAuthorizationError) {
    return NextResponse.json(
      { error: { code: 'PROJECT_ERROR', message: error.message } },
      { status: error.statusCode },
    );
  }
  const message =
    error instanceof Error ? error.message : 'Unexpected project member error.';
  return NextResponse.json(
    { error: { code: 'INTERNAL_ERROR', message } },
    { status: 500 },
  );
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsedParam = projectIdParamSchema.safeParse(params);
  if (!parsedParam.success) {
    return validationErrorResponse(parsedParam.error);
  }

  try {
    const service = new ProjectService(new SupabaseProjectRepository());
    const project = await service.getProject(
      auth.activeOrganization.organizationId,
      parsedParam.data.projectId,
    );
    if (!project) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Project not found.' } },
        { status: 404 },
      );
    }
    return NextResponse.json({ members: project.members });
  } catch (error) {
    return handleProjectError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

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

  const parsedBody = assignProjectMemberSchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  try {
    const service = new ProjectService(new SupabaseProjectRepository());
    const member = await service.assignMember(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedParam.data.projectId,
      parsedBody.data,
    );

    return NextResponse.json({ member }, { status: 201 });
  } catch (error) {
    return handleProjectError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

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

  const parsedBody = removeProjectMemberSchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  try {
    const service = new ProjectService(new SupabaseProjectRepository());
    await service.removeMember(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedParam.data.projectId,
      parsedBody.data.userId,
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleProjectError(error);
  }
}
