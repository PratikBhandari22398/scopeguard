import { notImplementedResponse } from '@/lib/utils/api-response';

export async function GET() {
  return notImplementedResponse({
    endpoint: 'GET /api/requirements',
    plannedPhase: 'Phase 4: Requirement Intelligence',
    message: 'Requirements registry endpoint requires Supabase persistence (Phase 4).',
  });
}
