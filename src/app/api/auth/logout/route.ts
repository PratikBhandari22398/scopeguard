import { NextResponse } from 'next/server';
import { ACTIVE_ORG_COOKIE } from '@/lib/auth/session';
import { getEnvReadiness } from '@/lib/security/env';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function POST() {
  if (getEnvReadiness().supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(ACTIVE_ORG_COOKIE);
  return response;
}
