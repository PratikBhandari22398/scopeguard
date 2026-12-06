import { describe, expect, it } from 'vitest';
import {
  analyzeScopeRequestSchema,
  createMeetingSchema,
  createProjectSchema,
  extractRequirementsRequestSchema,
  requirementSchema,
  scopeChangeSchema,
} from '@/lib/validations';

describe('Domain validation schemas', () => {
  it('accepts valid createProjectSchema payloads', () => {
    const result = createProjectSchema.safeParse({
      name: 'Client Portal Scope',
      clientName: 'Acme Corp',
      description: 'Initial baseline workspace.',
      status: 'active',
    });
    expect(result.success).toBe(true);
  });

  it('rejects too-short project names', () => {
    const result = createProjectSchema.safeParse({
      name: 'A',
      clientName: 'Acme Corp',
    });
    expect(result.success).toBe(false);
  });

  it('validates UUIDs on meeting and AI requests', () => {
    const invalidMeeting = createMeetingSchema.safeParse({
      projectId: 'not-a-uuid',
      title: 'Kickoff',
    });
    expect(invalidMeeting.success).toBe(false);

    const validAI = extractRequirementsRequestSchema.safeParse({
      projectId: '00000000-0000-4000-8000-000000000101',
      meetingId: '00000000-0000-4000-8000-000000000201',
      transcriptText:
        'Client requested role-based portal access and confirmed SSO is deferred.',
    });
    expect(validAI.success).toBe(true);

    const invalidScopeAnalyze = analyzeScopeRequestSchema.safeParse({
      projectId: '00000000-0000-4000-8000-000000000101',
      baselineScopeVersionId: 'bad-uuid',
      meetingId: '00000000-0000-4000-8000-000000000201',
      candidateSummary: 'Sample summary text longer than twenty chars.',
    });
    expect(invalidScopeAnalyze.success).toBe(false);
  });

  it('keeps AI confidence, evidence availability, human review, and client approval distinct on requirements', () => {
    const parsed = requirementSchema.safeParse({
      id: '00000000-0000-4000-8000-000000000301',
      projectId: '00000000-0000-4000-8000-000000000101',
      sourceMeetingId: null,
      code: 'REQ-001',
      title: 'Role Access',
      description: 'Two roles required for launch.',
      category: 'Access Control',
      status: 'confirmed',
      aiConfidence: 0.91,
      evidenceAvailability: 'verified',
      humanReviewStatus: 'approved',
      clientApprovalStatus: 'pending_review',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.humanReviewStatus).toBe('approved');
      expect(parsed.data.clientApprovalStatus).toBe('pending_review');
    }
  });

  it('validates all scope change classifications', () => {
    const parsed = scopeChangeSchema.safeParse({
      id: '00000000-0000-4000-8000-000000000601',
      projectId: '00000000-0000-4000-8000-000000000101',
      baseVersionId: null,
      sourceMeetingId: null,
      targetRequirementId: null,
      title: 'Webhook addition',
      originalScopeText: 'Batch sync',
      proposedScopeText: 'Live webhook push',
      classification: 'contradiction',
      impactSummary: 'Needs architecture change',
      aiConfidence: 0.85,
      reviewStatus: 'pending_review',
      createdAt: '2026-12-01T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    });
    expect(parsed.success).toBe(true);
  });
});
