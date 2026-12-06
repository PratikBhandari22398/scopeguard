import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { POST as createProjectPost } from '@/app/api/projects/route';
import { POST as extractRequirementsPost } from '@/app/api/ai/extract-requirements/route';

describe('API Contracts', () => {
  it('blocks unauthenticated POST /api/projects (401 when configured, 503 when unconfigured)', async () => {
    const req = new NextRequest('http://localhost:3000/api/projects', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Valid Project Name',
        clientName: 'Valid Client',
        status: 'active',
      }),
      headers: { 'content-type': 'application/json' },
    });

    const res = await createProjectPost(req);
    expect([401, 503]).toContain(res.status);
  });

  it('returns 400 when AI extraction receives invalid UUIDs', async () => {
    const req = new NextRequest('http://localhost:3000/api/ai/extract-requirements', {
      method: 'POST',
      body: JSON.stringify({
        projectId: 'invalid',
        meetingId: 'invalid',
        transcriptText: 'Too short',
      }),
      headers: { 'content-type': 'application/json' },
    });

    const res = await extractRequirementsPost(req);
    expect(res.status).toBe(400);
  });

  it('returns 501 Not Implemented (never fake success) on scaffolded AI extraction endpoint', async () => {
    const req = new NextRequest('http://localhost:3000/api/ai/extract-requirements', {
      method: 'POST',
      body: JSON.stringify({
        projectId: '11111111-1111-4111-8111-111111111111',
        meetingId: '22222222-2222-4222-8222-222222222222',
        transcriptText: 'Client requested SSO and audit trail logging across workspaces.',
      }),
      headers: { 'content-type': 'application/json' },
    });

    const res = await extractRequirementsPost(req);
    expect(res.status).toBe(501);
  });
});
