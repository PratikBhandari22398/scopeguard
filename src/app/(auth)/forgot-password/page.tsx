import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';
import { getEnvReadiness } from '@/lib/security/env';

export const metadata: Metadata = {
  title: 'Forgot Password',
};

export const dynamic = 'force-dynamic';

export default function ForgotPasswordPage() {
  const { supabaseConfigured } = getEnvReadiness();
  return <ForgotPasswordForm supabaseConfigured={supabaseConfigured} />;
}
