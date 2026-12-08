import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleDomainApiError } from '@/lib/utils/domain-api';
import { meetingIdParamSchema } from '@/lib/validations/meeting';
import { MeetingIntelligenceService } from '@/services/meetings/meeting-intelligence.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ meetingId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsed = meetingIdParamSchema.safeParse(params);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  try {
    const service = new MeetingIntelligenceService();
    const intelligence = await service.getMeetingIntelligence(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsed.data.meetingId,
    );
    return NextResponse.json({ intelligence });
  } catch (error) {
    return handleDomainApiError(error, 'Failed to load meeting intelligence.');
  }
}

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ meetingId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsed = meetingIdParamSchema.safeParse(params);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  try {
    const service = new MeetingIntelligenceService();
    const result = await service.generateAndSaveSummary(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsed.data.meetingId,
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleDomainApiError(error, 'Failed to summarize meeting.');
  }
}
