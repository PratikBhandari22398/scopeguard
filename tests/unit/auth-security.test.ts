import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it } from 'vitest';
import { selectActiveMembership } from '@/lib/auth/session';
import {
  generateInvitationToken,
  hashInvitationToken,
  sanitizeNextRedirectPath,
} from '@/lib/security/tokens';
import { middleware } from '@/middleware';

describe('Auth security, tokens, and protected route middleware', () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalPubKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalPubKey;
  });

  it('generates 64-char random tokens and deterministic SHA-256 hashes', () => {
    const { rawToken, tokenHash } = generateInvitationToken();
    expect(rawToken).toHaveLength(64);
    expect(tokenHash).toHaveLength(64);
    expect(rawToken).not.toBe(tokenHash);
    expect(hashInvitationToken(rawToken)).toBe(tokenHash);
  });

  it('blocks open-redirect targets on ?next= parameters', () => {
    expect(sanitizeNextRedirectPath('/settings/team')).toBe('/settings/team');
    expect(sanitizeNextRedirectPath('https://evil.example.com')).toBe('/dashboard');
    expect(sanitizeNextRedirectPath('//evil.example.com')).toBe('/dashboard');
    expect(sanitizeNextRedirectPath('/\\evil')).toBe('/dashboard');
  });

  it('enforces organization access isolation when selecting active membership', () => {
    const memberships = [
      {
        organizationId: 'org-1',
        name: 'Org One',
        slug: 'org-one',
        organizationType: 'agency',
        companySize: '1-5',
        workspacePurpose: 'all_in_one',
        role: 'owner' as const,
        joinedAt: '2026-12-06T00:00:00.000Z',
      },
    ];

    // Cookie specifying an organization the user does NOT belong to must be ignored
    const resolved = selectActiveMembership(memberships, 'org-unauthorized');
    expect(resolved?.organizationId).toBe('org-1');
  });

  it('redirects protected routes to /login when Supabase is unconfigured', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    const req = new NextRequest('http://localhost:3000/dashboard');
    const res = await middleware(req);
    expect(res.status).toBe(307);
    expect(res.headers.get('location')).toContain('/login');
    expect(res.headers.get('location')).toContain('next=%2Fdashboard');

    const publicReq = new NextRequest('http://localhost:3000/');
    const publicRes = await middleware(publicReq);
    expect(publicRes.status).toBe(200);
  });
});
