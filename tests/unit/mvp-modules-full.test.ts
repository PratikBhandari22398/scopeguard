import { describe, expect, it, vi } from 'vitest';
import { ActionItemService } from '@/services/action-items/action-item.service';
import { ProjectBriefService } from '@/services/brief/project-brief.service';
import { DecisionService } from '@/services/decisions/decision.service';
import { DeliverableService } from '@/services/deliverables/deliverable.service';
import { ScopeService } from '@/services/scope/scope.service';

const ORG_ID = '22222222-2222-4222-8222-222222222222';
const PROJECT_ID = '11111111-1111-4111-8111-111111111111';
const USER_ID = '33333333-3333-4333-8333-333333333333';
const MEETING_ID = '44444444-4444-4444-8444-444444444444';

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

const BASE_PROJECT = {
  id: PROJECT_ID,
  organizationId: ORG_ID,
  name: 'Meridian Portal',
  clientName: 'Meridian Corp',
  status: 'active' as const,
  priority: 'high' as const,
  description: 'Client portal modernization',
  startDate: '2026-12-01T00:00:00.000Z',
  expectedDeadline: '2026-12-30T00:00:00.000Z',
};

vi.mock('@/lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn().mockResolvedValue({
    from: vi.fn().mockImplementation((table: string) => {
      if (table === 'requirements') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                is: vi.fn().mockReturnValue({
                  order: vi.fn().mockResolvedValue({
                    data: [
                      {
                        id: 'req-1',
                        code: 'REQ-001',
                        title: 'Okta SSO',
                        description: 'Support Okta SAML 2.0',
                        category: 'integrations',
                        extraction_status: 'explicitly_approved',
                        status: 'confirmed',
                        human_review_status: 'approved',
                        client_approval_status: 'approved',
                      },
                      {
                        id: 'req-2',
                        code: 'REQ-002',
                        title: 'Legacy Export',
                        description: 'Conflicting CSV export format',
                        category: 'functional',
                        extraction_status: 'contradictory',
                        status: 'contradictory',
                        human_review_status: 'pending_review',
                        client_approval_status: 'pending_review',
                      },
                    ],
                  }),
                }),
              }),
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        is: vi.fn().mockReturnThis(),
        in: vi.fn().mockResolvedValue({ data: [] }),
      };
    }),
  }),
}));

describe('MVP Modules Full Verification (Steps 7-9)', () => {
  it('DecisionService throws 404 when decision does not exist and rejects viewer mutations', async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(null),
      update: vi.fn().mockResolvedValue(null),
      softDelete: vi.fn().mockResolvedValue(false),
    };
    const projectRepo = { findById: vi.fn().mockResolvedValue(BASE_PROJECT) };
    const service = new DecisionService(repo as never, projectRepo as never, {} as never);

    await expect(service.getDecision(MEMBER_ACTOR, 'dec-missing')).rejects.toMatchObject({
      statusCode: 404,
      code: 'DECISION_NOT_FOUND',
    });

    await expect(
      service.updateDecision(MEMBER_ACTOR, 'dec-missing', {
        lifecycleStatus: 'accepted',
      }),
    ).rejects.toMatchObject({ statusCode: 404, code: 'DECISION_NOT_FOUND' });

    await expect(
      service.updateDecision(VIEWER_ACTOR, 'dec-1', { lifecycleStatus: 'accepted' }),
    ).rejects.toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });
  });

  it('ScopeService maps RPC permission and not-found errors to 403 and 404', async () => {
    const changeRepo = {
      reviewChangeTx: vi
        .fn()
        .mockRejectedValueOnce(
          new Error('Failed to review scope change: Scope change not found.'),
        )
        .mockRejectedValueOnce(
          new Error(
            'Failed to review scope change: Only project leads or organization admins/owners can formally approve scope changes.',
          ),
        ),
    };
    const scopeService = new ScopeService(
      {} as never,
      changeRepo as never,
      { findById: vi.fn().mockResolvedValue(BASE_PROJECT) } as never,
      {} as never,
    );

    await expect(
      scopeService.reviewScopeChange(MEMBER_ACTOR, 'sc-missing', {
        reviewStatus: 'rejected',
      }),
    ).rejects.toMatchObject({ statusCode: 404, code: 'SCOPE_CHANGE_NOT_FOUND' });

    await expect(
      scopeService.reviewScopeChange(MEMBER_ACTOR, 'sc-1', {
        reviewStatus: 'approved',
      }),
    ).rejects.toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });
  });

  it('DeliverableService enforces 404 on missing deliverables and 403 for viewers', async () => {
    const repo = {
      update: vi.fn().mockResolvedValue(null),
      softDelete: vi.fn().mockResolvedValue(false),
    };
    const service = new DeliverableService(
      repo as never,
      { findById: vi.fn().mockResolvedValue(BASE_PROJECT) } as never,
    );

    await expect(
      service.updateDeliverable(MEMBER_ACTOR, 'del-missing', { status: 'completed' }),
    ).rejects.toMatchObject({ statusCode: 404, code: 'DELIVERABLE_NOT_FOUND' });

    await expect(service.deleteDeliverable(VIEWER_ACTOR, 'del-1')).rejects.toMatchObject({
      statusCode: 403,
      code: 'FORBIDDEN',
    });
  });

  it('ActionItemService rejects extraction when meeting has no transcript', async () => {
    const meetingRepo = {
      findById: vi.fn().mockResolvedValue({
        id: MEETING_ID,
        projectId: PROJECT_ID,
        title: 'Kickoff',
        transcriptText: 'Too short',
      }),
    };
    const service = new ActionItemService(
      {} as never,
      { findById: vi.fn().mockResolvedValue(BASE_PROJECT) } as never,
      meetingRepo as never,
    );

    await expect(
      service.extractFromMeeting(MEMBER_ACTOR, MEETING_ID),
    ).rejects.toMatchObject({ statusCode: 400, code: 'NO_TRANSCRIPT' });
  });

  it('ProjectBriefService aggregates live DB counts, milestones, risks, and clarifications', async () => {
    const briefService = new ProjectBriefService(
      { findById: vi.fn().mockResolvedValue(BASE_PROJECT) } as never,
      {
        getActiveBaseline: vi.fn().mockResolvedValue({
          id: 'ver-1',
          projectId: PROJECT_ID,
          versionNumber: 1,
          label: 'v1.0 SOW',
          isBaseline: true,
          approvalStatus: 'approved',
          snapshotJson: {},
          createdBy: USER_ID,
          lockedAt: '2026-12-05T10:00:00.000Z',
          createdAt: '2026-12-05T10:00:00.000Z',
        }),
        listApprovalsByProject: vi.fn().mockResolvedValue([]),
      } as never,
      {
        list: vi.fn().mockResolvedValue({
          items: [
            {
              id: 'sc-1',
              projectId: PROJECT_ID,
              title: 'Add SCIM provisioning',
              classification: 'added',
              proposedScopeText: 'Support Okta SCIM 2.0',
              impactSummary: 'Adds user sync endpoints',
              impactCertainty: 'estimated',
              contradictionDetails: null,
              reviewStatus: 'pending_review',
              aiConfidence: 0.9,
              createdAt: '2026-12-06T00:00:00.000Z',
              updatedAt: '2026-12-06T00:00:00.000Z',
            },
          ],
          total: 1,
          page: 1,
          pageSize: 100,
          totalPages: 1,
        }),
      } as never,
      {
        list: vi.fn().mockResolvedValue({
          items: [
            {
              id: 'del-1',
              projectId: PROJECT_ID,
              title: 'SSO Release',
              status: 'completed',
              dueDate: '2026-12-15T00:00:00.000Z',
              acceptanceCriteria: [],
              createdAt: '2026-12-01T00:00:00.000Z',
              updatedAt: '2026-12-02T00:00:00.000Z',
            },
          ],
          total: 1,
          page: 1,
          pageSize: 100,
          totalPages: 1,
        }),
      } as never,
      {
        list: vi.fn().mockResolvedValue({
          items: [
            {
              id: 'dec-1',
              projectId: PROJECT_ID,
              title: 'Use Okta SAML',
              rationale: 'Mandated by client security',
              lifecycleStatus: 'accepted',
              decidedByLabel: 'Client VP',
              decidedAt: '2026-12-04T00:00:00.000Z',
              evidenceQuote: 'Use Okta SAML.',
            },
          ],
          total: 1,
          page: 1,
          pageSize: 100,
          totalPages: 1,
          stats: { total: 1, proposed: 0, accepted: 1, rejected: 0, superseded: 0 },
        }),
      } as never,
      {
        list: vi.fn().mockResolvedValue({
          items: [
            {
              id: 'act-1',
              projectId: PROJECT_ID,
              title: 'Send metadata XML',
              assigneeName: 'Client IT',
              dueDate: '2026-12-01T00:00:00.000Z',
              status: 'open',
              isOverdue: true,
            },
          ],
          total: 1,
          page: 1,
          pageSize: 100,
          totalPages: 1,
        }),
      } as never,
      {
        listByProject: vi.fn().mockResolvedValue([
          {
            id: 'clar-1',
            projectId: PROJECT_ID,
            question: 'Is SCIM required in Phase 1?',
            status: 'open',
            createdAt: '2026-12-06T00:00:00.000Z',
            updatedAt: '2026-12-06T00:00:00.000Z',
          },
        ]),
      } as never,
    );

    const brief = await briefService.generateDynamicBrief(MEMBER_ACTOR, PROJECT_ID);

    expect(brief.executiveSummary.totalRequirements).toBe(2);
    expect(brief.executiveSummary.approvedRequirements).toBe(1);
    expect(brief.executiveSummary.openScopeChanges).toBe(1);
    expect(brief.executiveSummary.deliverablesCompleted).toBe(1);
    expect(brief.executiveSummary.overdueActionItems).toBe(1);
    expect(brief.executiveSummary.openClarifications).toBe(1);
    expect(brief.objectives).toContain('REQ-001: Okta SSO');
    expect(brief.risksAndDependencies.length).toBe(3); // open scope change + contradictory req + overdue action
    expect(brief.timelineMilestones[0]?.kind).toBe('action_due');
    expect(brief.timelineMilestones.some((m) => m.kind === 'baseline_locked')).toBe(true);
  });
});
