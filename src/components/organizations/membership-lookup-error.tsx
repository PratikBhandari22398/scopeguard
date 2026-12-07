import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { MembershipLookupError } from '@/lib/auth/session';

export function MembershipLookupErrorPanel({
  error,
  retryHref = '/dashboard',
}: {
  error: MembershipLookupError;
  retryHref?: string;
}) {
  const isPermissionDenied =
    error.code === '42501' || error.message.toLowerCase().includes('permission denied');

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-12 text-charcoal">
      <Card className="w-full max-w-xl">
        <CardHeader className="border-b border-beige">
          <Badge tone="terracotta" className="w-fit">
            Database Access Error ({error.code})
          </Badge>
          <CardTitle className="mt-2 flex items-center gap-2 text-lg">
            <AlertTriangle className="h-5 w-5 text-terracotta" aria-hidden="true" />
            Unable to load your workspace memberships
          </CardTitle>
          <CardDescription>
            Your account is signed in, but ScopeGuard could not read your organization
            membership from Supabase. Redirecting to onboarding was paused to prevent a
            redirect loop.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-5 text-sm">
          <div className="rounded-lg border border-terracotta/40 bg-terracotta/10 px-3.5 py-2.5 font-mono text-xs text-charcoal">
            {error.code}: {error.message}
          </div>

          {isPermissionDenied ? (
            <p className="text-xs leading-relaxed text-graphite">
              PostgreSQL returned <code>42501</code> (permission denied). Ensure the{' '}
              <code>authenticated</code> role has schema usage and{' '}
              <code>SELECT, INSERT, UPDATE, DELETE</code> privileges on ScopeGuard&apos;s{' '}
              <code>public</code> tables while keeping RLS policies enabled.
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2.5">
            <Link href={retryHref}>
              <Button type="button">Retry Workspace Load</Button>
            </Link>
            <Link href="/login">
              <Button type="button" variant="outline">
                Return to Sign In
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
