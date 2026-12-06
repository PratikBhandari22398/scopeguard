import { afterEach, describe, expect, it } from 'vitest';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { Database } from '@/lib/supabase/types';

describe('Supabase client configuration', () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalPubKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const originalAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalPubKey;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalAnonKey;
  });

  it('throws an actionable error when Supabase URL or publishable key is missing', () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    expect(() => createSupabaseBrowserClient()).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it('creates a typed browser client when URL and publishable key are provided', () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://wcgfcrjbsjnzyntcwslh.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test_placeholder';

    const client = createSupabaseBrowserClient();
    const typedQuery = client.from('projects').select('id, name, status');
    expect(typedQuery).toBeDefined();

    const dbCheck: keyof Database['public']['Tables'] = 'project_members';
    expect(dbCheck).toBe('project_members');
  });
});
