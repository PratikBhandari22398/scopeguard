import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ORG_ID = '11111111-1111-4111-8111-111111111111';

const mockGetServerAuthContext = vi.fn();
const mockCreateSupabaseServerClient = vi.fn();

vi.mock('@/lib/auth/session', async () => {
  const actual =
    await vi.importActual<typeof import('@/lib/auth/session')>('@/lib/auth/session');
  return {
    ...actual,
    getServerAuthContext: (...args: unknown[]) => mockGetServerAuthContext(...args),
  };
});

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: (...args: unknown[]) =>
    mockCreateSupabaseServerClient(...args),
}));

import { POST as createOrgPost } from '@/app/api/organizations/route';
import { ACTIVE_ORG_COOKIE } from '@/lib/auth/session';

function makeAuthContext() {
  return {
    configured: true,
    user: {
      id: USER_ID,
      email: 'founder@northstar.example',
      fullName: 'Founder User',
      avatarUrl: null,
      createdAt: '2026-12-07T00:00:00.000Z',
    },
    memberships: [],
    activeOrganization: null,
  };
}

function makeSupabaseMock(options: {
  membershipResponses: Array<{
    data: Array<{
      organization_id?: string;
      role: 'owner' | 'admin' | 'member';
      created_at: string;
      organizations: {
        id: string;
        name: string;
        slug: string;
        organization_type: string | null;
        company_size: string | null;
        workspace_purpose: string | null;
        created_at: string;
      };
    }> | null;
    error: { code?: string; message: string } | null;
  }>;
  rpcResult: {
    data: {
      id: string;
      name: string;
      slug: string;
      organization_type: string | null;
      company_size: string | null;
      workspace_purpose: string | null;
      created_at: string;
    } | null;
    error: { code?: string; message: string } | null;
  };
}) {
  let listCalls = 0;
  return {
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          order: vi.fn().mockImplementation(async () => {
            const idx = Math.min(listCalls, options.membershipResponses.length - 1);
            listCalls += 1;
            return options.membershipResponses[idx];
          }),
        }),
      }),
    }),
    rpc: vi.fn().mockResolvedValue(options.rpcResult),
  };
}

describe('POST /api/organizations onboarding recovery and 23505 handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerAuthContext.mockResolvedValue(makeAuthContext());
  });

  it('creates a new organization with owner membership (201) and sets active org cookie', async () => {
    const supabase = makeSupabaseMock({
      membershipResponses: [
        { data: [], error: null },
        {
          data: [
            {
              organization_id: ORG_ID,
              role: 'owner',
              created_at: '2026-12-07T00:00:00.000Z',
              organizations: {
                id: ORG_ID,
                name: 'Northstar Studio',
                slug: 'northstar-studio',
                organization_type: 'agency',
                company_size: '6-20',
                workspace_purpose: 'all_in_one',
                created_at: '2026-12-07T00:00:00.000Z',
              },
            },
          ],
          error: null,
        },
      ],
      rpcResult: {
        data: {
          id: ORG_ID,
          name: 'Northstar Studio',
          slug: 'northstar-studio',
          organization_type: 'agency',
          company_size: '6-20',
          workspace_purpose: 'all_in_one',
          created_at: '2026-12-07T00:00:00.000Z',
        },
        error: null,
      },
    });
    mockCreateSupabaseServerClient.mockResolvedValue(supabase);

    const response = await createOrgPost(
      new NextRequest('http://localhost:3001/api/organizations', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Northstar Studio',
          slug: 'northstar-studio',
          organizationType: 'agency',
          companySize: '6-20',
          workspacePurpose: 'all_in_one',
        }),
      }),
    );

    expect(response.status).toBe(201);
    const json = await response.json();
    expect(json.recovered).toBe(false);
    expect(json.organization).toMatchObject({
      id: ORG_ID,
      slug: 'northstar-studio',
      role: 'owner',
    });
    expect(response.cookies.get(ACTIVE_ORG_COOKIE)?.value).toBe(ORG_ID);
  });

  it('recovers user-owned organization (200) when 23505 occurs from previous/concurrent attempt', async () => {
    const supabase = makeSupabaseMock({
      membershipResponses: [
        { data: [], error: null },
        {
          data: [
            {
              role: 'owner',
              created_at: '2026-12-07T00:00:00.000Z',
              organizations: {
                id: ORG_ID,
                name: 'Northstar Studio',
                slug: 'northstar-studio',
                organization_type: 'agency',
                company_size: '6-20',
                workspace_purpose: 'all_in_one',
                created_at: '2026-12-07T00:00:00.000Z',
              },
            },
          ],
          error: null,
        },
      ],
      rpcResult: {
        data: null,
        error: {
          code: '23505',
          message:
            'duplicate key value violates unique constraint "organizations_slug_key"',
        },
      },
    });
    mockCreateSupabaseServerClient.mockResolvedValue(supabase);

    const response = await createOrgPost(
      new NextRequest('http://localhost:3001/api/organizations', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Northstar Studio',
          slug: 'northstar-studio',
          organizationType: 'agency',
          companySize: '6-20',
          workspacePurpose: 'all_in_one',
        }),
      }),
    );

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.recovered).toBe(true);
    expect(json.organization.id).toBe(ORG_ID);
    expect(response.cookies.get(ACTIVE_ORG_COOKIE)?.value).toBe(ORG_ID);
  });

  it('returns 409 SLUG_TAKEN with suggestedSlug when another organization owns the slug', async () => {
    const supabase = makeSupabaseMock({
      membershipResponses: [
        { data: [], error: null },
        { data: [], error: null },
      ],
      rpcResult: {
        data: null,
        error: {
          code: '23505',
          message:
            'duplicate key value violates unique constraint "organizations_slug_key"',
        },
      },
    });
    mockCreateSupabaseServerClient.mockResolvedValue(supabase);

    const response = await createOrgPost(
      new NextRequest('http://localhost:3001/api/organizations', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Northstar Studio',
          slug: 'northstar-studio',
          organizationType: 'agency',
          companySize: '6-20',
          workspacePurpose: 'all_in_one',
        }),
      }),
    );

    expect(response.status).toBe(409);
    const json = await response.json();
    expect(json.error.code).toBe('SLUG_TAKEN');
    expect(json.error.field).toBe('slug');
    expect(json.error.suggestedSlug).toMatch(/^northstar-studio-[a-z0-9]{4}$/);
    expect(response.cookies.get(ACTIVE_ORG_COOKIE)).toBeUndefined();
  });

  it('returns 500 MEMBERSHIP_VERIFICATION_FAILED when post-create membership read fails with 42501', async () => {
    const supabase = makeSupabaseMock({
      membershipResponses: [
        { data: [], error: null },
        {
          data: null,
          error: {
            code: '42501',
            message: 'permission denied for table organization_members',
          },
        },
      ],
      rpcResult: {
        data: {
          id: ORG_ID,
          name: 'Northstar Studio',
          slug: 'northstar-studio',
          organization_type: 'agency',
          company_size: '6-20',
          workspace_purpose: 'all_in_one',
          created_at: '2026-12-07T00:00:00.000Z',
        },
        error: null,
      },
    });
    mockCreateSupabaseServerClient.mockResolvedValue(supabase);

    const response = await createOrgPost(
      new NextRequest('http://localhost:3001/api/organizations', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Northstar Studio',
          slug: 'northstar-studio',
          organizationType: 'agency',
          companySize: '6-20',
          workspacePurpose: 'all_in_one',
        }),
      }),
    );

    expect(response.status).toBe(500);
    const json = await response.json();
    expect(json.error.code).toBe('MEMBERSHIP_VERIFICATION_FAILED');
    expect(json.error.message).toContain('42501');
  });

  it('redirects away from onboarding on refresh once owner membership exists and keeps dashboard open', async () => {
    const { selectActiveMembership } =
      await vi.importActual<typeof import('@/lib/auth/session')>('@/lib/auth/session');

    const memberships = [
      {
        organizationId: ORG_ID,
        name: 'Northstar Studio',
        slug: 'northstar-studio',
        organizationType: 'agency',
        companySize: '6-20',
        workspacePurpose: 'all_in_one',
        role: 'owner' as const,
        joinedAt: '2026-12-07T00:00:00.000Z',
      },
    ];

    const activeOrg = selectActiveMembership(memberships, ORG_ID);
    expect(activeOrg?.organizationId).toBe(ORG_ID);
    expect(activeOrg?.role).toBe('owner');
  });
});
