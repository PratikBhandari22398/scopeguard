import * as React from 'react';
import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/login-form';
import { LoadingState } from '@/components/shared/loading-state';
import { getEnvReadiness } from '@/lib/security/env';

export const metadata: Metadata = {
  title: 'Sign In',
};

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  const { supabaseConfigured } = getEnvReadiness();

  return (
    <React.Suspense fallback={<LoadingState title="Loading sign-in form" />}>
      <LoginForm supabaseConfigured={supabaseConfigured} />
    </React.Suspense>
  );
}
