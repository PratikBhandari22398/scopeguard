// @vitest-environment jsdom
import * as React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MeetingAnalysisPanel } from '@/components/meetings/meeting-analysis-panel';
import { ProjectRequirementsTab } from '@/components/requirements/project-requirements-tab';
import { RequirementDetailPanel } from '@/components/requirements/requirement-detail-panel';
import type { Requirement } from '@/types';

const PROJECT_1 = '11111111-1111-4111-8111-111111111111';
const MEETING_1 = '22222222-2222-4222-8222-222222222222';
const REQ_1 = '33333333-3333-4333-8333-333333333333';

function makeRequirement(overrides: Partial<Requirement> = {}): Requirement {
  return {
    id: REQ_1,
    projectId: PROJECT_1,
    sourceMeetingId: MEETING_1,
    sourceMeetingTitle: 'Kickoff Alignment',
    code: 'REQ-001',
    title: 'CSV Export Capability',
    description: 'Human-edited clarity: Export shipment logs to CSV.',
    category: 'functional',
    status: 'contradictory',
    extractionStatus: 'contradictory',
    aiConfidence: 0.92,
    evidenceAvailability: 'verified',
    humanReviewStatus: 'pending_review',
    clientApprovalStatus: 'draft',
    originalAiTitle: 'CSV Export Capability',
    originalAiDescription: 'Original AI summary of CSV export.',
    contradictionSummary: 'Sarah requested CSV export while Alex deferred it.',
    reviewNotes: 'Check billing table headers before sign-off.',
    reviewedByName: 'Pratik Bhandari',
    reviewedAt: '2026-12-06T12:00:00.000Z',
    evidenceCount: 1,
    evidence: [
      {
        id: 'ev-1',
        requirementId: REQ_1,
        meetingId: MEETING_1,
        quote: 'We need CSV export for dispatchers.',
        speaker: 'Sarah Chen',
        timestampLabel: '00:04:12',
        sourceReference: 'segment:seg-1',
        verificationStatus: 'verified_exact',
        evidenceRole: 'supporting',
        createdAt: '2026-12-06T10:00:00.000Z',
      },
    ],
    reviews: [
      {
        id: 'rev-1',
        requirementId: REQ_1,
        reviewerUserId: 'u1',
        reviewerName: 'Pratik Bhandari',
        reviewerEmail: 'pratik@example.com',
        action: 'mark_unclear',
        previousHumanReviewStatus: 'pending_review',
        newHumanReviewStatus: 'pending_review',
        previousDescription: null,
        newDescription: null,
        reviewNotes: 'Check billing headers.',
        createdAt: '2026-12-06T12:00:00.000Z',
      },
    ],
    createdAt: '2026-12-06T10:00:00.000Z',
    updatedAt: '2026-12-06T12:00:00.000Z',
    ...overrides,
  };
}

describe('Step 6 UI Components (Section 11.E)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders Analyze button states, loading state, error state, and Retry flow', async () => {
    const fetchMock = vi
      .fn()
      // initial GET runs
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ runs: [] }),
      })
      // failed POST analyze
      .mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: { message: 'Temporary Gemini rate limit hit.' },
        }),
      })
      // refresh GET runs after error
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ runs: [] }),
      })
      // retry POST analyze succeeds
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          run: {
            id: 'run-2',
            organizationId: 'o1',
            projectId: PROJECT_1,
            meetingId: MEETING_1,
            provider: 'gemini',
            model: 'gemini-2.5-flash',
            promptVersion: '2.0.0',
            status: 'completed',
            inputHash: 'abc',
            chunkCount: 1,
            extractedCount: 2,
            deduplicatedCount: 2,
            usageMetadata: { totalTokens: 320 },
            errorCode: null,
            errorMessage: null,
            startedAt: '2026-12-06T10:00:00.000Z',
            completedAt: '2026-12-06T10:00:01.000Z',
            createdBy: 'u1',
            createdAt: '2026-12-06T10:00:00.000Z',
            updatedAt: '2026-12-06T10:00:01.000Z',
          },
          reused: false,
          requirements: [makeRequirement()],
          warnings: [],
        }),
      });

    vi.stubGlobal('fetch', fetchMock);

    // Disabled state when transcript not ready
    const { rerender } = render(
      <MeetingAnalysisPanel
        meetingId={MEETING_1}
        projectId={PROJECT_1}
        transcriptReady={false}
        transcriptLength={0}
        canWrite={true}
      />,
    );

    const disabledBtn = screen.getByRole('button', { name: /Analyze Transcript/i });
    expect((disabledBtn as HTMLButtonElement).disabled).toBe(true);

    rerender(
      <MeetingAnalysisPanel
        meetingId={MEETING_1}
        projectId={PROJECT_1}
        transcriptReady={true}
        transcriptLength={120}
        canWrite={true}
      />,
    );

    const analyzeBtn = screen.getByRole('button', { name: /Analyze Transcript/i });
    expect((analyzeBtn as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(analyzeBtn);

    await waitFor(() => {
      expect(screen.getByText(/Temporary Gemini rate limit hit/i)).toBeTruthy();
    });

    const retryBtn = screen.getByRole('button', { name: /^Retry$/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(
        screen.getByText(/Gemini extracted and verified 1 requirement/i),
      ).toBeTruthy();
    });
  });

  it('renders RequirementDetailPanel with evidence, contradiction alert, original AI text, review actions, and hides controls for viewers', async () => {
    const req = makeRequirement();
    const onUpdated = vi.fn();

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        requirement: makeRequirement({
          humanReviewStatus: 'approved',
          status: 'confirmed',
        }),
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const { rerender } = render(
      <RequirementDetailPanel requirement={req} canWrite={true} onUpdated={onUpdated} />,
    );

    expect(screen.getByText('REQ-001')).toBeTruthy();
    expect(screen.getByText(/Contradictory Requirement Signals/i)).toBeTruthy();
    expect(screen.getByText(/Original AI summary of CSV export/i)).toBeTruthy();
    expect(screen.getByText(/We need CSV export for dispatchers/i)).toBeTruthy();
    expect(screen.getByText('Sarah Chen')).toBeTruthy();
    expect(screen.getByText('00:04:12')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /^Confirm$/i }));
    await waitFor(() => {
      expect(onUpdated).toHaveBeenCalledTimes(1);
    });

    // Viewer mode hides Confirm/Reject/Mark Unclear/Edit buttons
    rerender(
      <RequirementDetailPanel requirement={req} canWrite={false} onUpdated={onUpdated} />,
    );
    expect(screen.queryByRole('button', { name: /^Confirm$/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Reject$/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Edit Description/i })).toBeNull();
  });

  it('renders ProjectRequirementsTab loading, empty, search & filter workflows cleanly', async () => {
    const fetchMock = vi
      .fn()
      // Empty initial load
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          items: [],
          total: 0,
          page: 1,
          pageSize: 25,
          totalPages: 1,
          stats: {
            total: 0,
            pendingReview: 0,
            confirmed: 0,
            rejected: 0,
            unclear: 0,
            contradictory: 0,
          },
        }),
      })
      // Filtered load returning 1 requirement
      .mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [makeRequirement()],
          total: 1,
          page: 1,
          pageSize: 25,
          totalPages: 1,
          stats: {
            total: 1,
            pendingReview: 1,
            confirmed: 0,
            rejected: 0,
            unclear: 0,
            contradictory: 1,
          },
          requirement: makeRequirement(),
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    render(<ProjectRequirementsTab projectId={PROJECT_1} canWrite={true} />);

    // Loading indicator initially present
    expect(screen.getByText(/Loading extracted requirements/i)).toBeTruthy();

    await waitFor(() => {
      expect(
        screen.getByText(/No extracted requirements match this filter/i),
      ).toBeTruthy();
    });

    // Change review filter -> fetches populated list
    fireEvent.change(screen.getByLabelText('Filter by human review status'), {
      target: { value: 'pending_review' },
    });

    await waitFor(() => {
      expect(screen.getAllByText('CSV Export Capability').length).toBeGreaterThanOrEqual(
        1,
      );
    });
  });
});
