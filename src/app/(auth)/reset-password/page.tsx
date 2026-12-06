import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';
import { getEnvReadiness } from '@/lib/security/env';

export const metadata: Metadata = {
  title: 'Reset Password',
};

export const dynamic = 'force-dynamic';

export default function ResetPasswordPage() {
  const { supabaseConfigured } = getEnvReadiness();
  return <ResetPasswordForm supabaseConfigured={supabaseConfigured} />;
}
