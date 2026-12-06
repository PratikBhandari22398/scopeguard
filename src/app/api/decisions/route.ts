import { notImplementedResponse } from '@/lib/utils/api-response';

export async function GET() {
  return notImplementedResponse({
    endpoint: 'GET /api/decisions',
    plannedPhase: 'Phase 5: Decision Memory',
    message: 'Decision memory endpoint requires Supabase persistence (Phase 5).',
  });
}
