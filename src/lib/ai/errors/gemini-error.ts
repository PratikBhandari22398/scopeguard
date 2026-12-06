export type GeminiErrorCode =
  | 'MISSING_API_KEY'
  | 'MISSING_MODEL'
  | 'INVALID_REQUEST'
  | 'AUTHENTICATION_ERROR'
  | 'PERMISSION_DENIED'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'ABORTED'
  | 'SERVER_ERROR'
  | 'EMPTY_RESPONSE'
  | 'OVERSIZED_RESPONSE'
  | 'INVALID_JSON'
  | 'SCHEMA_VALIDATION_FAILED'
  | 'NETWORK_ERROR';

export function sanitizeGeminiErrorMessage(raw: string): string {
  return raw
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_API_KEY]')
    .replace(/AQ\.[A-Za-z0-9._-]{12,}/g, '[REDACTED_API_KEY]')
    .replace(/(?:api[_-]?key|x-goog-api-key|key)=[^&\s]+/gi, 'key=[REDACTED]')
    .slice(0, 400);
}

export class GeminiProviderError extends Error {
  readonly code: GeminiErrorCode;
  readonly statusCode: number;
  readonly retryable: boolean;

  constructor(
    code: GeminiErrorCode,
    message: string,
    options?: { statusCode?: number; retryable?: boolean },
  ) {
    super(sanitizeGeminiErrorMessage(message));
    this.name = 'GeminiProviderError';
    this.code = code;
    this.statusCode = options?.statusCode ?? defaultHttpStatusForCode(code);
    this.retryable = options?.retryable ?? isDefaultRetryable(code);
  }
}

function defaultHttpStatusForCode(code: GeminiErrorCode): number {
  switch (code) {
    case 'MISSING_API_KEY':
    case 'MISSING_MODEL':
      return 503;
    case 'INVALID_REQUEST':
      return 400;
    case 'AUTHENTICATION_ERROR':
      return 401;
    case 'PERMISSION_DENIED':
      return 403;
    case 'RATE_LIMITED':
      return 429;
    case 'TIMEOUT':
      return 504;
    case 'ABORTED':
      return 499;
    case 'EMPTY_RESPONSE':
    case 'OVERSIZED_RESPONSE':
    case 'INVALID_JSON':
    case 'SCHEMA_VALIDATION_FAILED':
      return 422;
    case 'SERVER_ERROR':
    case 'NETWORK_ERROR':
      return 502;
  }
}

function isDefaultRetryable(code: GeminiErrorCode): boolean {
  return (
    code === 'RATE_LIMITED' ||
    code === 'SERVER_ERROR' ||
    code === 'TIMEOUT' ||
    code === 'NETWORK_ERROR'
  );
}

export function classifyGeminiSdkError(
  error: unknown,
  wasTimeout = false,
): GeminiProviderError {
  if (error instanceof GeminiProviderError) {
    return error;
  }

  const errObj =
    error && typeof error === 'object' ? (error as Record<string, unknown>) : {};
  const name = typeof errObj.name === 'string' ? errObj.name : '';
  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof errObj.message === 'string'
        ? errObj.message
        : 'Gemini API request failed.';

  if (wasTimeout || name === 'APIConnectionTimeoutError') {
    return new GeminiProviderError(
      'TIMEOUT',
      'Gemini extraction request timed out before completion.',
      { statusCode: 504, retryable: true },
    );
  }

  if (name === 'AbortError' || name === 'APIUserAbortError') {
    return new GeminiProviderError(
      'ABORTED',
      'Gemini extraction request was cancelled.',
      { statusCode: 499, retryable: false },
    );
  }

  const numericStatus =
    typeof errObj.status === 'number'
      ? errObj.status
      : typeof errObj.statusCode === 'number'
        ? errObj.statusCode
        : null;

  if (numericStatus === 401) {
    return new GeminiProviderError(
      'AUTHENTICATION_ERROR',
      'Gemini API authentication failed. Verify server GEMINI_API_KEY configuration.',
      { statusCode: 401, retryable: false },
    );
  }

  if (numericStatus === 403) {
    return new GeminiProviderError(
      'PERMISSION_DENIED',
      'Gemini API rejected the request due to permissions or API key restrictions.',
      { statusCode: 403, retryable: false },
    );
  }

  if (numericStatus === 400 || numericStatus === 404 || numericStatus === 422) {
    return new GeminiProviderError(
      'INVALID_REQUEST',
      `Gemini rejected the extraction request (${numericStatus}): ${rawMessage}`,
      { statusCode: 400, retryable: false },
    );
  }

  if (numericStatus === 429) {
    return new GeminiProviderError(
      'RATE_LIMITED',
      'Gemini API rate limit or quota exceeded. Please wait briefly before retrying.',
      { statusCode: 429, retryable: true },
    );
  }

  if (numericStatus !== null && numericStatus >= 500) {
    return new GeminiProviderError(
      'SERVER_ERROR',
      `Gemini API temporary service failure (${numericStatus}).`,
      { statusCode: 502, retryable: true },
    );
  }

  if (/429|rate limit|quota/i.test(rawMessage)) {
    return new GeminiProviderError('RATE_LIMITED', 'Gemini API rate limit exceeded.', {
      statusCode: 429,
      retryable: true,
    });
  }

  if (/401|unauthenticated|api key not valid|invalid api key/i.test(rawMessage)) {
    return new GeminiProviderError(
      'AUTHENTICATION_ERROR',
      'Gemini API authentication failed.',
      { statusCode: 401, retryable: false },
    );
  }

  if (/403|permission denied/i.test(rawMessage)) {
    return new GeminiProviderError('PERMISSION_DENIED', 'Gemini API permission denied.', {
      statusCode: 403,
      retryable: false,
    });
  }

  if (/timeout|timed out|ETIMEDOUT|ECONNRESET|ENOTFOUND|fetch failed/i.test(rawMessage)) {
    return new GeminiProviderError(
      'NETWORK_ERROR',
      'Network error communicating with Gemini API.',
      { statusCode: 502, retryable: true },
    );
  }

  return new GeminiProviderError('SERVER_ERROR', rawMessage, {
    statusCode: 502,
    retryable: false,
  });
}
