import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleDomainApiError } from '@/lib/utils/domain-api';
import { uuidSchema } from '@/lib/validations/project';
import { ProjectBriefService } from '@/services/brief/project-brief.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ projectId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const { projectId } = await context.params;
  const parsedId = uuidSchema.safeParse(projectId);
  if (!parsedId.success) {
    return validationErrorResponse(parsedId.error);
  }

  try {
    const service = new ProjectBriefService();
    const brief = await service.generateDynamicBrief(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedId.data,
    );
    return NextResponse.json({ brief });
  } catch (error) {
    return handleDomainApiError(error, 'Failed to generate project brief.');
  }
}
