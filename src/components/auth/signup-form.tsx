'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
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
import { PasswordInput } from '@/components/auth/password-input';
import { sanitizeNextRedirectPath } from '@/lib/security/tokens';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { signupSchema, type SignupInput } from '@/lib/validations/auth';

export function SignupForm({ supabaseConfigured }: { supabaseConfigured: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextRedirectPath(searchParams.get('next'), '/onboarding');

  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
    mode: 'onBlur',
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: SignupInput) => {
    setServerError(null);
    if (!supabaseConfigured) {
      setServerError(
        'Cannot create an account until NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are set in .env.local.',
      );
      return;
    }

    try {
      const supabase = createSupabaseBrowserClient();
      const callbackUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: { full_name: values.fullName },
          emailRedirectTo: callbackUrl,
        },
      });

      if (error) {
        setServerError(error.message);
        return;
      }

      if (data.session) {
        router.push(nextPath);
        router.refresh();
        return;
      }

      router.push(
        `/verify-email?email=${encodeURIComponent(values.email)}&next=${encodeURIComponent(nextPath)}`,
      );
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to create account.');
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-beige">
        <Badge tone={supabaseConfigured ? 'sage' : 'terracotta'} className="w-fit">
          {supabaseConfigured
            ? 'Create Workspace Account'
            : 'Setup Required (.env.local)'}
        </Badge>
        <CardTitle className="mt-2 text-xl">Create Workspace Account</CardTitle>
        <CardDescription>
          Sign up with your name and work email to create or join a ScopeGuard
          organization.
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
            <Label htmlFor="reg-name">Full name</Label>
            <Input
              id="reg-name"
              autoComplete="name"
              placeholder="Your full name"
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? 'reg-name-error' : undefined}
              {...register('fullName')}
            />
            {errors.fullName ? (
              <p id="reg-name-error" role="alert" className="text-xs text-terracotta">
                {errors.fullName.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-email">Work email</Label>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@company.com"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'reg-email-error' : undefined}
              {...register('email')}
            />
            {errors.email ? (
              <p id="reg-email-error" role="alert" className="text-xs text-terracotta">
                {errors.email.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-password">Password</Label>
            <PasswordInput
              id="reg-password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby="reg-password-help"
              {...register('password')}
            />
            <p id="reg-password-help" className="text-xs text-muted">
              Minimum 8 characters.
            </p>
            {errors.password ? (
              <p role="alert" className="text-xs text-terracotta">
                {errors.password.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-confirm-password">Confirm password</Label>
            <PasswordInput
              id="reg-confirm-password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={errors.confirmPassword ? 'reg-confirm-error' : undefined}
              {...register('confirmPassword')}
            />
            {errors.confirmPassword ? (
              <p id="reg-confirm-error" role="alert" className="text-xs text-terracotta">
                {errors.confirmPassword.message}
              </p>
            ) : null}
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Creating account...
              </>
            ) : (
              'Create account'
            )}
          </Button>

          <p className="text-center text-xs text-muted">
            Already have an account?{' '}
            <Link
              href={
                nextPath !== '/onboarding'
                  ? `/login?next=${encodeURIComponent(nextPath)}`
                  : '/login'
              }
              className="font-medium text-charcoal underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
