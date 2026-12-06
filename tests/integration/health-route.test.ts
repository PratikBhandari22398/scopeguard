import { describe, expect, it } from 'vitest';
import { GET as healthGet } from '@/app/api/health/route';

describe('GET /api/health', () => {
  it('returns 200 with service metadata and readiness booleans', async () => {
    const response = await healthGet();
    expect(response.status).toBe(200);

    const json = await response.json();
    expect(json.status).toBe('ok');
    expect(json.service).toBe('ScopeGuard');
    expect(json.implementationStatus).toBe('implemented');
    expect(typeof json.readiness.supabaseConfigured).toBe('boolean');
  });
});
