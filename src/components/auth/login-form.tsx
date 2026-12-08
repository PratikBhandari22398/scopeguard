'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/auth/password-input';
import { sanitizeNextRedirectPath } from '@/lib/security/tokens';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { loginSchema, type LoginInput } from '@/lib/validations/auth';

export function LoginForm({ supabaseConfigured }: { supabaseConfigured: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextRedirectPath(searchParams.get('next'), '/dashboard');
  const queryError = searchParams.get('error');

  const [serverError, setServerError] = React.useState<string | null>(() => {
    if (queryError === 'supabase_unconfigured') {
      return 'Supabase environment variables are not configured in .env.local yet.';
    }
    if (queryError === 'invalid_auth_callback') {
      return 'Authentication verification link was invalid or incomplete. Please sign in again.';
    }
    return queryError || null;
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginInput) => {
    setServerError(null);
    if (!supabaseConfigured) {
      setServerError(
        'Cannot sign in until NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are set in .env.local.',
      );
      return;
    }

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        setServerError(error.message);
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-beige">
        <Badge tone={supabaseConfigured ? 'sage' : 'terracotta'} className="w-fit">
          {supabaseConfigured ? 'Welcome Back' : 'Setup Required (.env.local)'}
        </Badge>
        <CardTitle className="mt-2 text-xl">Sign in to ScopeGuard</CardTitle>
        <CardDescription>
          Access your organization&apos;s project memory, requirements, and scope
          baselines.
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

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Work email</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@company.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              {...register('email')}
            />
            {errors.email ? (
              <p id="login-email-error" role="alert" className="text-xs text-terracotta">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs text-muted underline-offset-4 hover:text-charcoal hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'login-password-error' : undefined}
              {...register('password')}
            />
            {errors.password ? (
              <p
                id="login-password-error"
                role="alert"
                className="text-xs text-terracotta"
              >
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Signing in...
              </>
            ) : (
              'Sign in'
            )}
          </Button>

          <div className="space-y-2 border-t border-beige pt-4">
            <Link
              href="/demo"
              className={buttonVariants({ variant: 'secondary', className: 'w-full' })}
            >
              Open Interactive Demo (No Account Needed)
            </Link>
            <p className="text-center text-xs text-muted">
              New to ScopeGuard?{' '}
              <Link
                href={
                  nextPath !== '/dashboard'
                    ? `/register?next=${encodeURIComponent(nextPath)}`
                    : '/register'
                }
                className="font-medium text-charcoal underline-offset-4 hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
