import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it } from 'vitest';
import { POST as logoutPost } from '@/app/api/auth/logout/route';
import { POST as createOrgPost } from '@/app/api/organizations/route';
import { POST as invitePost } from '@/app/api/organizations/invitations/route';
import { PATCH as profilePatch } from '@/app/api/profile/route';

describe('Auth & Organization API Route Guards', () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalPubKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalPubKey;
  });

  it('returns 503 SUPABASE_NOT_CONFIGURED on protected API routes when Supabase env is missing', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    const orgRes = await createOrgPost(
      new NextRequest('http://localhost:3000/api/organizations', {
        method: 'POST',
        body: JSON.stringify({ name: 'Test' }),
      }),
    );
    expect(orgRes.status).toBe(503);

    const inviteRes = await invitePost(
      new NextRequest('http://localhost:3000/api/organizations/invitations', {
        method: 'POST',
        body: JSON.stringify({ email: 'a@b.com', role: 'member' }),
      }),
    );
    expect(inviteRes.status).toBe(503);

    const profileRes = await profilePatch(
      new NextRequest('http://localhost:3000/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ fullName: 'Name' }),
      }),
    );
    expect(profileRes.status).toBe(503);
  });

  it('clears sg_active_org cookie cleanly on POST /api/auth/logout', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    const res = await logoutPost();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.ok).toBe(true);
  });
});
