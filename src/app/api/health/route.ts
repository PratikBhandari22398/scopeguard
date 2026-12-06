import { NextResponse } from 'next/server';
import { APP_CONFIG } from '@/config/app.config';
import { getEnvReadiness } from '@/lib/security/env';

export async function GET() {
  const readiness = getEnvReadiness();

  return NextResponse.json(
    {
      status: 'ok',
      service: APP_CONFIG.name,
      version: APP_CONFIG.version,
      timestamp: new Date().toISOString(),
      implementationStatus: 'implemented',
      readiness,
    },
    { status: 200 },
  );
}
