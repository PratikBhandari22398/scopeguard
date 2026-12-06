'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/auth/password-input';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { resetPasswordSchema, type ResetPasswordInput } from '@/lib/validations/auth';

export function ResetPasswordForm({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [updated, setUpdated] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onBlur',
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: ResetPasswordInput) => {
    setServerError(null);

    if (!supabaseConfigured) {
      setServerError('Supabase Auth is not configured in .env.local.');
      return;
    }

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({
        password: values.password,
      });

      if (error) {
        setServerError(error.message);
        return;
      }

      setUpdated(true);
      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 1200);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to update password.');
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-beige">
        <Badge tone={supabaseConfigured ? 'olive' : 'terracotta'} className="w-fit">
          {supabaseConfigured ? 'Set New Password' : 'Setup Required (.env.local)'}
        </Badge>
        <CardTitle className="mt-2 text-xl">Choose a new password</CardTitle>
        <CardDescription>
          Update the password for your authenticated ScopeGuard recovery session.
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-5">
        {serverError ? (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-terracotta/50 bg-terracotta/15 px-3.5 py-2.5 text-xs text-charcoal"
          >
            {serverError}
          </div>
        ) : null}

        {updated ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-olive/30 bg-sage/50 p-4 text-sm text-charcoal"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-olive"
              aria-hidden="true"
            />
            <p>Password updated successfully. Redirecting to your workspace...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="new-password">New password</Label>
              <PasswordInput
                id="new-password"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
                {...register('password')}
              />
              {errors.password ? (
                <p role="alert" className="text-xs text-terracotta">
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm-new-password">Confirm new password</Label>
              <PasswordInput
                id="confirm-new-password"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.confirmPassword)}
                {...register('confirmPassword')}
              />
              {errors.confirmPassword ? (
                <p role="alert" className="text-xs text-terracotta">
                  {errors.confirmPassword.message}
                </p>
              ) : null}
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Updating password...
                </>
              ) : (
                'Update password'
              )}
            </Button>

            <p className="text-center text-xs text-muted">
              Link expired?{' '}
              <Link
                href="/forgot-password"
                className="font-medium text-charcoal hover:underline"
              >
                Request a new reset link
              </Link>
            </p>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
