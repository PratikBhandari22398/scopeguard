import { notImplementedResponse } from '@/lib/utils/api-response';

export async function GET() {
  return notImplementedResponse({
    endpoint: 'GET /api/scope-changes',
    plannedPhase: 'Phase 6: Scope Intelligence',
    message: 'Scope changes endpoint requires Supabase persistence (Phase 6).',
  });
}
