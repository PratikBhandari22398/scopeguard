import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import {
  GeminiProviderError,
  sanitizeGeminiErrorMessage,
} from '@/lib/ai/errors/gemini-error';
import { validationErrorResponse } from '@/lib/utils/api-response';

export class DomainServiceError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
    this.name = 'DomainServiceError';
  }
}

export function handleDomainApiError(
  error: unknown,
  fallbackMessage = 'Unexpected server error.',
): NextResponse {
  if (error instanceof DomainServiceError) {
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

  const raw = error instanceof Error ? error.message : fallbackMessage;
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
