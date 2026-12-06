import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { POST as createProjectPost } from '@/app/api/projects/route';
import { POST as extractRequirementsPost } from '@/app/api/ai/extract-requirements/route';

describe('Scaffolded API Contracts', () => {
  it('returns 400 when POST /api/projects receives invalid payload', async () => {
    const req = new NextRequest('http://localhost:3000/api/projects', {
      method: 'POST',
      body: JSON.stringify({ name: 'X' }),
      headers: { 'content-type': 'application/json' },
    });

    const res = await createProjectPost(req);
    expect(res.status).toBe(400);
  });

  it('returns 501 Not Implemented (never fake success) when valid POST /api/projects hits unconfigured DB', async () => {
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
    expect(res.status).toBe(501);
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
});
