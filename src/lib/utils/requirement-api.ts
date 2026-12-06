import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import {
  GeminiProviderError,
  sanitizeGeminiErrorMessage,
} from '@/lib/ai/errors/gemini-error';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { RequirementAuthorizationError } from '@/services/requirements/requirement.service';

export function handleRequirementApiError(error: unknown): NextResponse {
  if (error instanceof RequirementAuthorizationError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: sanitizeGeminiErrorMessage(error.message),
        },
      },
      { status: error.statusCode },
    );
  }

  if (error instanceof GeminiProviderError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: error.message,
        },
      },
      { status: error.statusCode },
    );
  }

  if (error instanceof ZodError) {
    return validationErrorResponse(error);
  }

  const raw =
    error instanceof Error ? error.message : 'Unexpected requirement processing failure.';
  return NextResponse.json(
    {
      error: {
        code: 'INTERNAL_ERROR',
        message: sanitizeGeminiErrorMessage(raw),
      },
    },
    { status: 500 },
  );
}
