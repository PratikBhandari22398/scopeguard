import { NextResponse, type NextRequest } from 'next/server';
import { getEnvReadiness } from '@/lib/security/env';
import { sanitizeNextRedirectPath } from '@/lib/security/tokens';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const tokenHash = requestUrl.searchParams.get('token_hash');
  const type = requestUrl.searchParams.get('type');
  const nextPath = sanitizeNextRedirectPath(
    requestUrl.searchParams.get('next'),
    '/dashboard',
  );

  if (!getEnvReadiness().supabaseConfigured) {
    return NextResponse.redirect(
      new URL('/login?error=supabase_unconfigured', requestUrl.origin),
    );
  }

  const supabase = await createSupabaseServerClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
    }
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(error.message)}`, requestUrl.origin),
    );
  }

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as 'signup' | 'recovery' | 'invite' | 'email',
    });
    if (!error) {
      return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
    }
    return NextResponse.redirect(
      new URL(`/login?error=${encodeURIComponent(error.message)}`, requestUrl.origin),
    );
  }

  return NextResponse.redirect(
    new URL('/login?error=invalid_auth_callback', requestUrl.origin),
  );
}
