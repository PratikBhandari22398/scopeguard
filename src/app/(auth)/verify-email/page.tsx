import * as React from 'react';
import type { Metadata } from 'next';
import { VerifyEmailPanel } from '@/components/auth/verify-email-panel';
import { LoadingState } from '@/components/shared/loading-state';
import { getEnvReadiness } from '@/lib/security/env';

export const metadata: Metadata = {
  title: 'Verify Email',
};

export const dynamic = 'force-dynamic';

export default function VerifyEmailPage() {
  const { supabaseConfigured } = getEnvReadiness();

  return (
    <React.Suspense fallback={<LoadingState title="Loading verification status" />}>
      <VerifyEmailPanel supabaseConfigured={supabaseConfigured} />
    </React.Suspense>
  );
}
