import * as React from 'react';
import type { Metadata } from 'next';
import { SignupForm } from '@/components/auth/signup-form';
import { LoadingState } from '@/components/shared/loading-state';
import { getEnvReadiness } from '@/lib/security/env';

export const metadata: Metadata = {
  title: 'Create Account',
};

export const dynamic = 'force-dynamic';

export default function RegisterPage() {
  const { supabaseConfigured } = getEnvReadiness();

  return (
    <React.Suspense fallback={<LoadingState title="Loading signup form" />}>
      <SignupForm supabaseConfigured={supabaseConfigured} />
    </React.Suspense>
  );
}
