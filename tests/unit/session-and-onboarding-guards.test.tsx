// @vitest-environment jsdom
import * as React from 'react';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const ORG_ID = '11111111-1111-4111-8111-111111111111';
const USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const mockRedirect = vi.fn((path: string) => {
  throw new Error(`NEXT_REDIRECT:${path}`);
});
const mockCookies = vi.fn();
const mockCreateSupabaseServerClient = vi.fn();
const mockGetEnvReadiness = vi.fn();

vi.mock('next/navigation', () => ({
  redirect: (path: string) => mockRedirect(path),
}));

vi.mock('next/headers', () => ({
  cookies: () => mockCookies(),
}));

vi.mock('@/lib/security/env', () => ({
  getEnvReadiness: () => mockGetEnvReadiness(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: () => mockCreateSupabaseServerClient(),
}));

import DashboardLayout from '@/app/(dashboard)/layout';
import OnboardingPage from '@/app/onboarding/page';
import { ACTIVE_ORG_COOKIE, getServerAuthContext } from '@/lib/auth/session';

describe('Session membership lookup & onboarding redirect guards', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetEnvReadiness.mockReturnValue({
      supabaseConfigured: true,
      supabaseAdminConfigured: false,
      geminiConfigured: true,
      openRouterConfigured: false,
      whisperConfigured: false,
      appUrlConfigured: true,
    });
    mockCookies.mockResolvedValue({
      get: vi
        .fn()
        .mockImplementation((name: string) =>
          name === ACTIVE_ORG_COOKIE ? { value: ORG_ID } : undefined,
        ),
    });
  });

  it('surfaces membershipLookupError when Supabase returns 42501 instead of looping to onboarding', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    mockCreateSupabaseServerClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: USER_ID,
              email: 'user@example.com',
              created_at: '2026-12-07T00:00:00.000Z',
              user_metadata: {},
            },
          },
          error: null,
        }),
      },
      from: vi.fn().mockImplementation((table: string) => {
        if (table === 'profiles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
              }),
            }),
          };
        }
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              order: vi.fn().mockResolvedValue({
                data: null,
                error: {
                  code: '42501',
                  message: 'permission denied for table organization_members',
                },
              }),
            }),
          }),
        };
      }),
    });

    const ctx = await getServerAuthContext();
    expect(ctx.memberships).toEqual([]);
    expect(ctx.membershipLookupError).toEqual({
      code: '42501',
      message: 'permission denied for table organization_members',
    });

    const layoutElement = await DashboardLayout({
      children: React.createElement('div', null, 'Dashboard Child'),
    });
    render(layoutElement as React.ReactElement);

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(screen.getByText(/Database Access Error \(42501\)/i)).toBeTruthy();
    expect(
      screen.getByText(/permission denied for table organization_members/i),
    ).toBeTruthy();

    errorSpy.mockRestore();
  });

  it('redirects away from /onboarding and keeps dashboard open once membership exists', async () => {
    mockCreateSupabaseServerClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: USER_ID,
              email: 'founder@example.com',
              created_at: '2026-12-07T00:00:00.000Z',
              user_metadata: { full_name: 'Founder' },
            },
          },
          error: null,
        }),
      },
      from: vi.fn().mockImplementation((table: string) => {
        if (table === 'profiles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({
                  data: {
                    id: USER_ID,
                    email: 'founder@example.com',
                    full_name: 'Founder',
                    avatar_url: null,
                    created_at: '2026-12-07T00:00:00.000Z',
                  },
                  error: null,
                }),
              }),
            }),
          };
        }
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              order: vi.fn().mockResolvedValue({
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
                    },
                  },
                ],
                error: null,
              }),
            }),
          }),
        };
      }),
    });

    await expect(OnboardingPage()).rejects.toThrow('NEXT_REDIRECT:/dashboard');

    const dashboardElement = await DashboardLayout({
      children: React.createElement('div', null, 'Workspace Ready'),
    });
    expect(dashboardElement).toBeTruthy();
    expect(mockRedirect).toHaveBeenCalledTimes(1);
  });
});
