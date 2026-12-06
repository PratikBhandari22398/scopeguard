'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Loader2, MailCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

export function VerifyEmailPanel({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const searchParams = useSearchParams();
  const email = searchParams.get('email') ?? '';
  const [resending, setResending] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleResend = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    if (!supabaseConfigured || !email) {
      setErrorMessage(
        !supabaseConfigured
          ? 'Supabase Auth is not configured in .env.local.'
          : 'No email address provided in link.',
      );
      return;
    }

    setResending(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        },
      });
      if (error) {
        setErrorMessage(error.message);
      } else {
        setStatusMessage(`Verification email resent to ${email}.`);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not resend verification email.',
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <Card>
      <CardHeader className="border-b border-beige">
        <Badge tone="olive" className="w-fit">
          Email Verification
        </Badge>
        <CardTitle className="mt-2 flex items-center gap-2 text-xl">
          <MailCheck className="h-5 w-5 text-olive" aria-hidden="true" />
          Confirm your email address
        </CardTitle>
        <CardDescription>
          {email
            ? `We sent a verification link to ${email}.`
            : 'Check your inbox for a Supabase verification link.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-5 text-sm text-graphite">
        <p>
          Click the confirmation link in your email to activate your ScopeGuard account
          and continue to organization onboarding.
        </p>

        {statusMessage ? (
          <div
            role="status"
            className="rounded-lg border border-olive/30 bg-sage/50 px-3.5 py-2.5 text-xs text-charcoal"
          >
            {statusMessage}
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-lg border border-terracotta/50 bg-terracotta/15 px-3.5 py-2.5 text-xs text-charcoal"
          >
            {errorMessage}
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          {email ? (
            <Button
              type="button"
              variant="secondary"
              onClick={handleResend}
              disabled={resending}
              className="w-full"
            >
              {resending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Resending...
                </>
              ) : (
                'Resend verification email'
              )}
            </Button>
          ) : null}
          <Link href="/login" className="block">
            <Button variant="outline" className="w-full">
              Back to Sign In
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
