import { NextResponse } from 'next/server';
import type { ZodError } from 'zod';

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: unknown;
    plannedPhase?: string;
    implementationStatus?: 'implemented' | 'scaffolded' | 'planned';
  };
}

export function validationErrorResponse(error: ZodError): NextResponse<ApiErrorEnvelope> {
  return NextResponse.json(
    {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed.',
        details: error.flatten(),
      },
    },
    { status: 400 },
  );
}

export function notImplementedResponse(params: {
  endpoint: string;
  plannedPhase: string;
  message: string;
}): NextResponse<ApiErrorEnvelope> {
  return NextResponse.json(
    {
      error: {
        code: 'NOT_IMPLEMENTED',
        message: params.message,
        plannedPhase: params.plannedPhase,
        implementationStatus: 'scaffolded',
        details: { endpoint: params.endpoint },
      },
    },
    { status: 501 },
  );
}
