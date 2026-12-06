import { describe, expect, it } from 'vitest';
import {
  getEnvReadiness,
  getSupabasePublicConfig,
  validateClientEnv,
  validateServerEnv,
} from '@/lib/security/env';

describe('Environment validation helpers', () => {
  it('accepts empty placeholder env during foundation setup', () => {
    const client = validateClientEnv({});
    expect(client.valid).toBe(true);

    const server = validateServerEnv({});
    expect(server.valid).toBe(true);
    expect(server.readiness.supabaseConfigured).toBe(false);
  });

  it('rejects malformed URLs in client or server environment variables', () => {
    const invalid = validateClientEnv({
      NEXT_PUBLIC_SUPABASE_URL: 'not-a-valid-url',
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.issues[0]).toContain('NEXT_PUBLIC_SUPABASE_URL');
  });

  it('reports readiness booleans accurately using publishable key without leaking values', () => {
    const readiness = getEnvReadiness({
      NEXT_PUBLIC_SUPABASE_URL: 'https://wcgfcrjbsjnzyntcwslh.supabase.co',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_placeholder',
      GEMINI_API_KEY: 'placeholder_gemini_key',
    });
    expect(readiness.supabaseConfigured).toBe(true);
    expect(readiness.supabaseAdminConfigured).toBe(false);
    expect(readiness.geminiConfigured).toBe(true);
  });

  it('validates Supabase public config and throws helpful messages when missing', () => {
    expect(() => getSupabasePublicConfig({})).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
    expect(() =>
      getSupabasePublicConfig({
        NEXT_PUBLIC_SUPABASE_URL: 'https://wcgfcrjbsjnzyntcwslh.supabase.co',
      }),
    ).toThrow(/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);

    const valid = getSupabasePublicConfig({
      NEXT_PUBLIC_SUPABASE_URL: 'https://wcgfcrjbsjnzyntcwslh.supabase.co',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_placeholder',
    });
    expect(valid.url).toBe('https://wcgfcrjbsjnzyntcwslh.supabase.co');
  });
});
