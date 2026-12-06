import crypto from 'node:crypto';
import { assertServerRuntime } from './env';

export function generateInvitationToken(): { rawToken: string; tokenHash: string } {
  assertServerRuntime('generateInvitationToken');
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashInvitationToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashInvitationToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

/**
 * Prevents open-redirect attacks on ?next=... auth redirects by permitting
 * only same-origin relative paths starting with a single slash.
 */
export function sanitizeNextRedirectPath(
  nextPath: string | null | undefined,
  fallback = '/dashboard',
): string {
  if (!nextPath) return fallback;
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return fallback;
  }
  return trimmed;
}
