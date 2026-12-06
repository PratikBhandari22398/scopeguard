import { NextResponse, type NextRequest } from 'next/server';
import { requireActiveOrgApiAuth } from '@/lib/auth/api-guard';
import { checkRateLimit } from '@/lib/security/rate-limit';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { handleRequirementApiError } from '@/lib/utils/requirement-api';
import { meetingIdParamSchema } from '@/lib/validations/meeting';
import { analyzeMeetingBodySchema } from '@/lib/validations/requirement';
import { SupabaseRequirementRepository } from '@/repositories/requirements/requirement.repository';
import { RequirementExtractionService } from '@/services/requirements/requirement-extraction.service';
import { RequirementService } from '@/services/requirements/requirement.service';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ meetingId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsedParams = meetingIdParamSchema.safeParse(params);
  if (!parsedParams.success) {
    return validationErrorResponse(parsedParams.error);
  }

  try {
    const repo = new SupabaseRequirementRepository();
    const meeting = await repo.getMeetingForAnalysis(
      auth.activeOrganization.organizationId,
      parsedParams.data.meetingId,
    );
    if (!meeting) {
      return NextResponse.json(
        { error: { code: 'MEETING_NOT_FOUND', message: 'Meeting not found.' } },
        { status: 404 },
      );
    }

    const reqService = new RequirementService(repo);
    const runs = await reqService.listMeetingExtractionRuns(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      meeting.projectId,
      meeting.id,
    );

    return NextResponse.json({ runs });
  } catch (error) {
    return handleRequirementApiError(error);
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ meetingId: string }> },
) {
  const auth = await requireActiveOrgApiAuth();
  if (!auth.ok) return auth.response;

  const params = await context.params;
  const parsedParams = meetingIdParamSchema.safeParse(params);
  if (!parsedParams.success) {
    return validationErrorResponse(parsedParams.error);
  }

  const rate = checkRateLimit(
    `analyze:${auth.activeOrganization.organizationId}:${auth.user.id}`,
    { maxRequests: 10, windowMs: 60_000 },
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: {
          code: 'RATE_LIMITED',
          message: `Too many extraction requests. Retry in ${rate.retryAfterSeconds} seconds.`,
        },
      },
      {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSeconds) },
      },
    );
  }

  let body: unknown = {};
  const contentLength = request.headers.get('content-length');
  if (contentLength && Number(contentLength) > 0) {
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } },
        { status: 400 },
      );
    }
  } else {
    const rawText = await request.text().catch(() => '');
    if (rawText.trim()) {
      try {
        body = JSON.parse(rawText);
      } catch {
        return NextResponse.json(
          {
            error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' },
          },
          { status: 400 },
        );
      }
    }
  }

  const parsedBody = analyzeMeetingBodySchema.safeParse(body);
  if (!parsedBody.success) {
    return validationErrorResponse(parsedBody.error);
  }

  try {
    const service = new RequirementExtractionService(new SupabaseRequirementRepository());
    const result = await service.extractFromMeeting(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedParams.data.meetingId,
      {
        forceRerun: parsedBody.data.forceRerun,
        signal: request.signal,
      },
    );

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleRequirementApiError(error);
  }
}
