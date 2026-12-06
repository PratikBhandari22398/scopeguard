import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { assertServerRuntime, getSupabasePublicConfig } from '@/lib/security/env';
import type { Database } from './types';

export async function createSupabaseServerClient(): Promise<SupabaseClient<Database>> {
  assertServerRuntime('createSupabaseServerClient');

  const { url, publishableKey } = getSupabasePublicConfig();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component where setting cookies is a no-op;
          // middleware handles session refresh when enabled.
        }
      },
    },
  });
}
