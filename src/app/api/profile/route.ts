import { NextResponse, type NextRequest } from 'next/server';
import { requireApiAuth } from '@/lib/auth/api-guard';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { validationErrorResponse } from '@/lib/utils/api-response';
import { updateProfileSchema } from '@/lib/validations/auth';

export async function GET() {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  return NextResponse.json({ profile: auth.context.user });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiAuth();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: 'INVALID_JSON', message: 'Request body must be valid JSON.' } },
      { status: 400 },
    );
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return validationErrorResponse(parsed.error);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('profiles')
    .update({
      full_name: parsed.data.fullName,
      avatar_url: parsed.data.avatarUrl || null,
    })
    .eq('id', auth.context.user.id)
    .select('id, email, full_name, avatar_url, created_at')
    .single();

  if (error) {
    return NextResponse.json(
      { error: { code: 'PROFILE_UPDATE_FAILED', message: error.message } },
      { status: 400 },
    );
  }

  return NextResponse.json({
    profile: {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      avatarUrl: data.avatar_url,
      createdAt: data.created_at,
    },
  });
}
