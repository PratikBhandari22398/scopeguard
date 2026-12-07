// @vitest-environment jsdom
import * as React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OnboardingForm } from '@/components/organizations/onboarding-form';

const mockReplace = vi.fn();
const mockRefresh = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockReplace,
    refresh: mockRefresh,
  }),
}));

describe('OnboardingForm', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    global.fetch = originalFetch;
  });

  it('prevents duplicate submissions on double-click and redirects cleanly after creation/recovery', async () => {
    let resolveFetch!: (value: Response) => void;
    const fetchPromise = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    const fetchMock = vi.fn().mockReturnValue(fetchPromise);
    global.fetch = fetchMock as unknown as typeof fetch;

    render(<OnboardingForm userEmail="founder@northstar.example" />);

    fireEvent.change(screen.getByLabelText(/Organization name/i), {
      target: { value: 'Northstar Studio' },
    });

    const submitButton = screen.getByRole('button', {
      name: /Create Organization & Enter Workspace/i,
    });
    const form = submitButton.closest('form')!;

    fireEvent.submit(form);
    fireEvent.submit(form);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    resolveFetch(
      new Response(
        JSON.stringify({
          organization: { id: 'org-1', slug: 'northstar-studio', role: 'owner' },
          recovered: true,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/dashboard');
    });

    // Remains locked while redirecting so extra clicks cannot fire another POST
    fireEvent.submit(form);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((submitButton as HTMLButtonElement).disabled).toBe(true);
  });

  it('validates invalid/empty form submission and blocks fetch', async () => {
    const fetchMock = vi.fn();
    global.fetch = fetchMock as unknown as typeof fetch;

    render(<OnboardingForm userEmail="founder@northstar.example" />);

    const submitButton = screen.getByRole('button', {
      name: /Create Organization & Enter Workspace/i,
    });
    fireEvent.submit(submitButton.closest('form')!);

    await waitFor(() => {
      expect(
        screen.getByText(/Organization name must be at least 2 characters/i),
      ).toBeTruthy();
      expect(screen.getByText(/Slug must be at least 2 characters/i)).toBeTruthy();
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('displays slug collision error and allows applying suggested available slug', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'SLUG_TAKEN',
              field: 'slug',
              suggestedSlug: 'northstar-studio-a1b2',
              message:
                'This workspace URL slug is already in use by another organization.',
            },
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            organization: { id: 'org-2', slug: 'northstar-studio-a1b2', role: 'owner' },
            recovered: false,
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      );

    global.fetch = fetchMock as unknown as typeof fetch;

    render(<OnboardingForm userEmail="founder@northstar.example" />);

    fireEvent.change(screen.getByLabelText(/Organization name/i), {
      target: { value: 'Northstar Studio' },
    });

    const submitButton = screen.getByRole('button', {
      name: /Create Organization & Enter Workspace/i,
    });
    fireEvent.submit(submitButton.closest('form')!);

    await waitFor(() => {
      expect(
        screen.getAllByText(/already in use by another organization/i).length,
      ).toBeGreaterThan(0);
    });

    const suggestionBtn = screen.getByRole('button', {
      name: /Use northstar-studio-a1b2/i,
    });
    fireEvent.click(suggestionBtn);

    const slugInput = screen.getByLabelText(/Workspace URL slug/i) as HTMLInputElement;
    expect(slugInput.value).toBe('northstar-studio-a1b2');

    fireEvent.submit(submitButton.closest('form')!);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(mockReplace).toHaveBeenCalledWith('/dashboard');
    });
  });
});
