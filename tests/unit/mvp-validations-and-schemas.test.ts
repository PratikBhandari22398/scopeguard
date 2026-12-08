import { describe, expect, it } from 'vitest';
import { geminiActionItemExtractionResponseSchema } from '@/lib/ai/schemas/action-item-extraction';
import { geminiDecisionExtractionResponseSchema } from '@/lib/ai/schemas/decision-extraction';
import { geminiScopeComparisonResponseSchema } from '@/lib/ai/schemas/scope-comparison';
import { createActionItemSchema } from '@/lib/validations/action-item';
import {
  createClarificationSchema,
  updateClarificationSchema,
} from '@/lib/validations/clarification';
import { createDecisionSchema, updateDecisionSchema } from '@/lib/validations/decision';
import {
  createDeliverableSchema,
  updateDeliverableSchema,
} from '@/lib/validations/deliverable';
import {
  analyzeScopeSchema,
  createScopeBaselineSchema,
  reviewScopeChangeSchema,
} from '@/lib/validations/scope';

describe('MVP Validations & AI Schemas (Steps 7-9)', () => {
  it('validates decision creation and lifecycle updates', () => {
    const valid = createDecisionSchema.safeParse({
      title: 'Adopt Okta SAML for enterprise SSO',
      rationale: 'Client security team mandated SAML 2.0 before production launch.',
      lifecycleStatus: 'proposed',
      evidenceQuote: 'We must launch with Okta SAML 2.0.',
      speaker: 'Sarah',
      timestampLabel: '00:12:10',
    });
    expect(valid.success).toBe(true);

    const invalid = createDecisionSchema.safeParse({
      title: 'No',
      rationale: 'Bad',
    });
    expect(invalid.success).toBe(false);

    const update = updateDecisionSchema.safeParse({
      lifecycleStatus: 'accepted',
      reviewNotes: 'Confirmed in steering committee.',
    });
    expect(update.success).toBe(true);
  });

  it('validates scope baseline, analyze-scope, and scope review schemas', () => {
    expect(
      createScopeBaselineSchema.safeParse({
        label: 'v1.0 SOW Baseline',
        approvalNotes: 'Signed off by client VP',
      }).success,
    ).toBe(true);

    expect(
      analyzeScopeSchema.safeParse({
        projectId: '11111111-1111-4111-8111-111111111111',
        proposedRequestText: 'Add multi-region active-active failover.',
      }).success,
    ).toBe(true);

    expect(
      reviewScopeChangeSchema.safeParse({
        reviewStatus: 'approved',
        reviewNotes: 'Approved as paid CR-04',
      }).success,
    ).toBe(true);
  });

  it('validates deliverable, action item, and clarification schemas', () => {
    expect(
      createDeliverableSchema.safeParse({
        title: 'SSO & RBAC Production Milestone',
        ownerName: 'Alex',
        acceptanceCriteria: ['SAML login works', 'Viewer role cannot mutate'],
      }).success,
    ).toBe(true);

    expect(
      updateDeliverableSchema.safeParse({
        status: 'in_progress',
        progressPercent: 60,
        toggleCriterion: {
          id: '11111111-1111-4111-8111-111111111111',
          isMet: true,
        },
      }).success,
    ).toBe(true);

    expect(
      createActionItemSchema.safeParse({
        title: 'Send Okta ACS URL to client IT',
        priority: 'high',
        assigneeName: 'Priya',
      }).success,
    ).toBe(true);

    expect(
      createClarificationSchema.safeParse({
        question: 'Is SCIM group sync required for Phase 1?',
      }).success,
    ).toBe(true);

    expect(
      updateClarificationSchema.safeParse({
        id: '11111111-1111-4111-8111-111111111111',
        answer: 'Phase 2 only.',
        status: 'answered',
      }).success,
    ).toBe(true);
  });

  it('validates Gemini structured output schemas for decisions, scope comparison, and action items', () => {
    expect(
      geminiDecisionExtractionResponseSchema.safeParse({
        decisions: [
          {
            title: 'Defer mobile offline mode to Phase 2',
            rationale: 'Both teams agreed web launch takes priority.',
            decidedByLabel: 'Client PM',
            proposedLifecycleStatus: 'accepted',
            evidenceQuote: 'Let us defer offline mobile sync to Phase 2.',
            speaker: 'Client PM',
            timestampLabel: '00:22:05',
            relatedRequirementCode: 'REQ-003',
            confidence: 0.91,
          },
        ],
      }).success,
    ).toBe(true);

    expect(
      geminiScopeComparisonResponseSchema.safeParse({
        changes: [
          {
            title: 'Add SCIM automated user provisioning',
            classification: 'added',
            originalScopeText: null,
            proposedScopeText: 'Support Okta SCIM 2.0 automated user provisioning.',
            explanation: 'SCIM provisioning was not part of the v1.0 baseline.',
            contradictionDetails: null,
            targetRequirementCode: 'REQ-001',
            evidenceQuotes: [
              {
                quote: 'We also need SCIM provisioning before launch.',
                speaker: 'Client IT',
                timestamp: '00:18:40',
              },
            ],
            impactSummary: 'Adds identity sync endpoints and webhook verification.',
            effortImpact: 'Estimated +3 engineering days',
            timelineImpact: 'May push UAT by 1 week',
            costImpact: null,
            dependencyImpact: 'Requires Okta sandbox tenant',
            impactCertainty: 'estimated',
            confidence: 0.88,
          },
        ],
      }).success,
    ).toBe(true);

    expect(
      geminiActionItemExtractionResponseSchema.safeParse({
        actionItems: [
          {
            title: 'Share Okta metadata XML',
            description: 'Client IT to upload metadata XML.',
            assigneeName: 'Client IT',
            dueDateIso: null,
            priority: 'high',
            sourceQuote: 'I will share the Okta metadata XML by Friday.',
            speaker: 'Client IT',
            timestampLabel: '00:31:12',
          },
        ],
      }).success,
    ).toBe(true);
  });
});
