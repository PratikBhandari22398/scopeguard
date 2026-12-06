'use client';

import * as React from 'react';
import Link from 'next/link';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@/lib/validations/auth';

export function ForgotPasswordForm({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [sentTo, setSentTo] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onBlur',
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordInput) => {
    setServerError(null);
    setSentTo(null);

    if (!supabaseConfigured) {
      setServerError(
        'Supabase Auth is not configured in .env.local. Password reset emails cannot be dispatched yet.',
      );
      return;
    }

    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo,
      });

      if (error) {
        setServerError(error.message);
        return;
      }

      setSentTo(values.email);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : 'Unable to request password reset.',
      );
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-beige">
        <Badge tone={supabaseConfigured ? 'olive' : 'terracotta'} className="w-fit">
          {supabaseConfigured ? 'Password Recovery' : 'Setup Required (.env.local)'}
        </Badge>
        <CardTitle className="mt-2 text-xl">Reset your password</CardTitle>
        <CardDescription>
          Enter your work email and we will send a secure Supabase recovery link.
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

        {sentTo ? (
          <div
            role="status"
            className="space-y-4 rounded-lg border border-olive/30 bg-sage/45 p-4 text-sm text-charcoal"
          >
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-olive"
                aria-hidden="true"
              />
              <p>
                If an account exists for <span className="font-medium">{sentTo}</span>, a
                password reset link has been sent. Open the link in your inbox to set a
                new password.
              </p>
            </div>
            <Link href="/login" className="block">
              <Button variant="outline" className="w-full">
                Return to Sign In
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="forgot-email">Work email</Label>
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'forgot-email-error' : undefined}
                {...register('email')}
              />
              {errors.email ? (
                <p
                  id="forgot-email-error"
                  role="alert"
                  className="text-xs text-terracotta"
                >
                  {errors.email.message}
                </p>
              ) : null}
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Sending reset link...
                </>
              ) : (
                'Send reset link'
              )}
            </Button>

            <p className="text-center text-xs text-muted">
              Remembered it?{' '}
              <Link href="/login" className="font-medium text-charcoal hover:underline">
                Back to sign in
              </Link>
            </p>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
