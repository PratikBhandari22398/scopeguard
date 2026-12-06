import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { createProjectSchema, projectListQuerySchema } from '@/lib/validations/project';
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
    error instanceof Error ? error.message : 'Unexpected project operation failure.';
  return NextResponse.json(
    { error: { code: 'INTERNAL_ERROR', message } },
    { status: 500 },
  );
}

export async function GET(request: NextRequest) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const sp = request.nextUrl.searchParams;
  const parsedQuery = projectListQuerySchema.safeParse({
    search: sp.get('search') ?? undefined,
    status: sp.get('status') ?? undefined,
    sortBy: sp.get('sortBy') ?? undefined,
    page: sp.get('page') ?? undefined,
    pageSize: sp.get('pageSize') ?? undefined,
    includeArchived: sp.get('includeArchived') ?? undefined,
  });

  if (!parsedQuery.success) {
    return validationErrorResponse(parsedQuery.error);
  }

  try {
    const service = new ProjectService(new SupabaseProjectRepository());
    const result = await service.listProjects(
      auth.activeOrganization.organizationId,
      parsedQuery.data,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleProjectError(error);
  }
}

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

  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  try {
    const service = new ProjectService(new SupabaseProjectRepository());
    const project = await service.createProject(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsed.data,
    );

    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return handleProjectError(error);
  }
}
