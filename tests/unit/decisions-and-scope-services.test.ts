import { describe, expect, it, vi } from 'vitest';
import { DomainServiceError } from '@/lib/utils/domain-api';
import { ActionItemService } from '@/services/action-items/action-item.service';
import { DecisionService } from '@/services/decisions/decision.service';
import { DeliverableService } from '@/services/deliverables/deliverable.service';
import { ScopeService } from '@/services/scope/scope.service';

const PROJECT_ID = '11111111-1111-4111-8111-111111111111';
const ORG_ID = '22222222-2222-4222-8222-222222222222';
const USER_ID = '33333333-3333-4333-8333-333333333333';

const VIEWER_ACTOR = {
  userId: USER_ID,
  organizationId: ORG_ID,
  organizationRole: 'viewer' as const,
};

const MEMBER_ACTOR = {
  userId: USER_ID,
  organizationId: ORG_ID,
  organizationRole: 'member' as const,
};

function makeProjectRepo(found = true) {
  return {
    findById: vi.fn().mockResolvedValue(
      found
        ? {
            id: PROJECT_ID,
            organizationId: ORG_ID,
            name: 'Acme Portal',
            clientName: 'Acme Corp',
            status: 'active',
            priority: 'high',
          }
        : null,
    ),
  };
}

describe('MVP Services RBAC & Business Rules (Steps 7-9)', () => {
  it('blocks viewer role from creating decisions, baselines, deliverables, and action items', async () => {
    const decisionService = new DecisionService(
      {} as never,
      makeProjectRepo() as never,
      {} as never,
    );
    await expect(
      decisionService.createDecision(VIEWER_ACTOR, PROJECT_ID, {
        title: 'Test Decision',
        rationale: 'Test rationale here',
      }),
    ).rejects.toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });

    const scopeService = new ScopeService(
      {} as never,
      {} as never,
      makeProjectRepo() as never,
      {} as never,
    );
    await expect(
      scopeService.lockBaseline(VIEWER_ACTOR, PROJECT_ID, { label: 'v1.0' }),
    ).rejects.toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });

    const deliverableService = new DeliverableService(
      {} as never,
      makeProjectRepo() as never,
    );
    await expect(
      deliverableService.createDeliverable(VIEWER_ACTOR, PROJECT_ID, {
        title: 'Release 1',
      }),
    ).rejects.toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });

    const actionService = new ActionItemService(
      {} as never,
      makeProjectRepo() as never,
      {} as never,
    );
    await expect(
      actionService.createActionItem(VIEWER_ACTOR, PROJECT_ID, {
        title: 'Follow up with client',
      }),
    ).rejects.toMatchObject({ statusCode: 403, code: 'FORBIDDEN' });
  });

  it('requires an active scope baseline before running scope comparison', async () => {
    const scopeService = new ScopeService(
      { getActiveBaseline: vi.fn().mockResolvedValue(null) } as never,
      {} as never,
      makeProjectRepo() as never,
      {} as never,
    );

    await expect(
      scopeService.analyzeScopeAgainstBaseline(MEMBER_ACTOR, {
        projectId: PROJECT_ID,
        proposedRequestText: 'Add new SSO provider',
      }),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'NO_ACTIVE_BASELINE',
    } satisfies Partial<DomainServiceError>);
  });

  it('throws 404 when project does not belong to actor organization', async () => {
    const decisionService = new DecisionService(
      {} as never,
      makeProjectRepo(false) as never,
      {} as never,
    );

    await expect(
      decisionService.listDecisions(MEMBER_ACTOR, { projectId: PROJECT_ID }),
    ).rejects.toMatchObject({
      statusCode: 404,
      code: 'PROJECT_NOT_FOUND',
    });
  });
});
