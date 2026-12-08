import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { GET as listActionItemsGet } from '@/app/api/action-items/route';
import { POST as analyzeScopePost } from '@/app/api/ai/analyze-scope/route';
import { GET as listDecisionsGet } from '@/app/api/decisions/route';
import { GET as listDeliverablesGet } from '@/app/api/deliverables/route';
import {
  GET as listMeetingsGet,
  POST as createMeetingPost,
} from '@/app/api/meetings/route';
import { POST as uploadMeetingPost } from '@/app/api/meetings/upload/route';
import { GET as projectBriefGet } from '@/app/api/projects/[projectId]/brief/route';
import { GET as projectClarificationsGet } from '@/app/api/projects/[projectId]/clarifications/route';
import { POST as lockBaselinePost } from '@/app/api/projects/[projectId]/scope-versions/route';
import { GET as listScopeChangesGet } from '@/app/api/scope-changes/route';

const PROJECT_ID = '11111111-1111-4111-8111-111111111111';

describe('MVP API Authentication Contracts (Steps 7-9 & Legacy Routes)', () => {
  it('blocks unauthenticated requests across decisions, scope, deliverables, action items, brief, and meetings routes', async () => {
    const getChecks = [
      listDecisionsGet(new NextRequest('http://localhost:3000/api/decisions')),
      listScopeChangesGet(new NextRequest('http://localhost:3000/api/scope-changes')),
      listDeliverablesGet(new NextRequest('http://localhost:3000/api/deliverables')),
      listActionItemsGet(new NextRequest('http://localhost:3000/api/action-items')),
      listMeetingsGet(new NextRequest('http://localhost:3000/api/meetings')),
      projectBriefGet(
        new NextRequest(`http://localhost:3000/api/projects/${PROJECT_ID}/brief`),
        { params: Promise.resolve({ projectId: PROJECT_ID }) },
      ),
      projectClarificationsGet(
        new NextRequest(
          `http://localhost:3000/api/projects/${PROJECT_ID}/clarifications`,
        ),
        { params: Promise.resolve({ projectId: PROJECT_ID }) },
      ),
    ];

    const responses = await Promise.all(getChecks);
    for (const res of responses) {
      expect([401, 503]).toContain(res.status);
    }
  });

  it('blocks unauthenticated POST mutations on analyze-scope, scope-versions, meetings, and meetings/upload', async () => {
    const postChecks = [
      analyzeScopePost(
        new NextRequest('http://localhost:3000/api/ai/analyze-scope', {
          method: 'POST',
          body: JSON.stringify({ projectId: PROJECT_ID, proposedRequestText: 'Add SSO' }),
          headers: { 'content-type': 'application/json' },
        }),
      ),
      lockBaselinePost(
        new NextRequest(
          `http://localhost:3000/api/projects/${PROJECT_ID}/scope-versions`,
          {
            method: 'POST',
            body: JSON.stringify({ label: 'v1.0' }),
            headers: { 'content-type': 'application/json' },
          },
        ),
        { params: Promise.resolve({ projectId: PROJECT_ID }) },
      ),
      createMeetingPost(
        new NextRequest('http://localhost:3000/api/meetings', {
          method: 'POST',
          body: JSON.stringify({ projectId: PROJECT_ID, title: 'Kickoff' }),
          headers: { 'content-type': 'application/json' },
        }),
      ),
      uploadMeetingPost(
        new NextRequest('http://localhost:3000/api/meetings/upload', {
          method: 'POST',
          body: JSON.stringify({ projectId: PROJECT_ID, title: 'Kickoff' }),
          headers: { 'content-type': 'application/json' },
        }),
      ),
    ];

    const responses = await Promise.all(postChecks);
    for (const res of responses) {
      expect([401, 503]).toContain(res.status);
    }
  });
});
