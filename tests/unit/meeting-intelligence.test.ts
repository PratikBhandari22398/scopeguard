import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { MeetingIntelligenceService } from '@/services/meetings/meeting-intelligence.service';
import { GET, POST } from '@/app/api/meetings/[meetingId]/intelligence/route';

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn().mockResolvedValue({
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            eq: () => ({
              is: () => Promise.resolve({ data: [], error: null }),
            }),
          }),
        }),
      }),
    }),
  }),
}));

const ORG_ID = '11111111-1111-4111-8111-111111111111';
const PROJECT_ID = '22222222-2222-4222-8222-222222222222';
const MEETING_ID = '33333333-3333-4333-8333-333333333333';
const USER_ID = '44444444-4444-4444-8444-444444444444';

const MEMBER_ACTOR = {
  userId: USER_ID,
  organizationId: ORG_ID,
  organizationRole: 'member' as const,
};

const VIEWER_ACTOR = {
  userId: USER_ID,
  organizationId: ORG_ID,
  organizationRole: 'viewer' as const,
};

describe('MeetingIntelligenceService', () => {
  it('throws 404 when meeting does not exist in organization', async () => {
    const service = new MeetingIntelligenceService(
      { findById: vi.fn().mockResolvedValue(null) } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await expect(
      service.getMeetingIntelligence(MEMBER_ACTOR, MEETING_ID),
    ).rejects.toMatchObject({ statusCode: 404, code: 'MEETING_NOT_FOUND' });
  });

  it('blocks viewer role from generating AI meeting summary', async () => {
    const service = new MeetingIntelligenceService(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await expect(
      service.generateAndSaveSummary(VIEWER_ACTOR, MEETING_ID),
    ).rejects.toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });
  });

  it('throws 400 when generating summary for a meeting without transcript text', async () => {
    const service = new MeetingIntelligenceService(
      {
        findById: vi.fn().mockResolvedValue({
          id: MEETING_ID,
          projectId: PROJECT_ID,
          organizationId: ORG_ID,
          title: 'Kickoff',
          transcriptText: 'Too short',
        }),
      } as never,
      {
        findById: vi.fn().mockResolvedValue({ id: PROJECT_ID, name: 'Acme' }),
      } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await expect(
      service.generateAndSaveSummary(MEMBER_ACTOR, MEETING_ID),
    ).rejects.toMatchObject({ statusCode: 400, code: 'NO_TRANSCRIPT' });
  });

  it('aggregates requirements, decisions, actions, scope changes, and evidence for a meeting', async () => {
    const service = new MeetingIntelligenceService(
      {
        findById: vi.fn().mockResolvedValue({
          id: MEETING_ID,
          projectId: PROJECT_ID,
          organizationId: ORG_ID,
          title: 'Sprint Review',
          summary: 'Agreed on SSO rollout.',
          transcriptText: 'Client: We need SSO login for all admins.',
        }),
      } as never,
      {
        findById: vi.fn().mockResolvedValue({ id: PROJECT_ID, name: 'Acme Portal' }),
      } as never,
      {
        listExtractionRunsByMeeting: vi.fn().mockResolvedValue([]),
        listPaginatedByOrganization: vi.fn().mockResolvedValue({
          items: [
            {
              id: 'req-1',
              code: 'REQ-001',
              title: 'Admin SSO Login',
              description: 'Support Google SSO for admin users',
              status: 'unclear',
              category: 'feature',
              evidence: [
                {
                  id: 'ev-1',
                  meetingId: MEETING_ID,
                  quote: 'We need SSO login for all admins.',
                  speaker: 'Client',
                  timestampLabel: '00:01:12',
                  verificationStatus: 'verified',
                },
              ],
            },
          ],
        }),
      } as never,
      {
        list: vi.fn().mockResolvedValue({
          items: [
            {
              id: 'dec-1',
              meetingId: MEETING_ID,
              title: 'Use Google SSO',
              rationale: 'Matches enterprise security policy',
              lifecycleStatus: 'accepted',
              evidenceQuote: 'Let us standardize on Google SSO.',
              speaker: 'Maya',
              timestampLabel: '00:02:00',
            },
            {
              id: 'dec-other',
              meetingId: 'other-meeting',
              title: 'Other meeting decision',
              lifecycleStatus: 'proposed',
            },
          ],
        }),
      } as never,
      {
        list: vi.fn().mockResolvedValue({
          items: [
            {
              id: 'act-1',
              meetingId: MEETING_ID,
              title: 'Share OAuth credentials',
              status: 'open',
              sourceQuote: 'I will send the OAuth credentials by Friday.',
              assigneeName: 'Maya',
            },
          ],
        }),
      } as never,
      {
        list: vi.fn().mockResolvedValue({
          items: [
            {
              id: 'sc-1',
              sourceMeetingId: MEETING_ID,
              title: 'Add SAML support',
              classification: 'addition',
              reviewStatus: 'pending_review',
              impactSummary: 'Adds 2 weeks to auth milestone.',
              dependencyImpact: 'Requires IdP metadata from client.',
            },
          ],
        }),
      } as never,
      {
        getActiveBaseline: vi.fn().mockResolvedValue({
          id: 'sv-1',
          versionNumber: 1,
          label: 'Approved Baseline',
        }),
      } as never,
    );

    const intelligence = await service.getMeetingIntelligence(MEMBER_ACTOR, MEETING_ID);

    expect(intelligence.summary).toBe('Agreed on SSO rollout.');
    expect(intelligence.hasActiveBaseline).toBe(true);
    expect(intelligence.activeBaselineLabel).toBe('v1 · Approved Baseline');
    expect(intelligence.requirements).toHaveLength(1);
    expect(intelligence.decisions).toHaveLength(1);
    expect(intelligence.actionItems).toHaveLength(1);
    expect(intelligence.scopeChanges).toHaveLength(1);
    expect(intelligence.evidence).toHaveLength(3);
    expect(intelligence.openQuestions.length).toBeGreaterThanOrEqual(1);
    expect(intelligence.risksAndDependencies.length).toBeGreaterThanOrEqual(1);
  });
});

describe('Meeting Intelligence API Route', () => {
  it('returns 401 or 503 when unauthenticated for GET and POST', async () => {
    const getRes = await GET(
      new NextRequest('http://localhost/api/meetings/test/intelligence'),
      {
        params: Promise.resolve({ meetingId: MEETING_ID }),
      },
    );
    expect([401, 503]).toContain(getRes.status);

    const postRes = await POST(
      new NextRequest('http://localhost/api/meetings/test/intelligence', {
        method: 'POST',
      }),
      { params: Promise.resolve({ meetingId: MEETING_ID }) },
    );
    expect([401, 503]).toContain(postRes.status);
  });
});
