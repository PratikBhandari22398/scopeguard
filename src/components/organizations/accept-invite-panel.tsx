'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export function AcceptInvitePanel({
  token,
  userEmail,
}: {
  token: string;
  userEmail: string;
}) {
  const router = useRouter();
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [accepted, setAccepted] = React.useState(false);

  const handleAccept = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const response = await fetch('/api/organizations/invitations/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(payload?.error?.message ?? 'Unable to accept invitation.');
        return;
      }

      setAccepted(true);
      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 900);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to accept invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="border-b border-beige">
        <Badge tone="olive" className="w-fit">
          Organization Invitation
        </Badge>
        <CardTitle className="mt-2 text-xl">Join ScopeGuard Workspace</CardTitle>
        <CardDescription>
          Signed in as <span className="font-medium text-charcoal">{userEmail}</span>.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-5">
        {error ? (
          <div
            role="alert"
            className="rounded-lg border border-terracotta/50 bg-terracotta/15 px-3.5 py-2.5 text-xs text-charcoal"
          >
            {error}
          </div>
        ) : null}

        {accepted ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-olive/30 bg-sage/50 p-3.5 text-sm text-charcoal"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-olive"
              aria-hidden="true"
            />
            <p>Invitation accepted! Redirecting to the organization workspace...</p>
          </div>
        ) : (
          <Button
            type="button"
            onClick={handleAccept}
            disabled={submitting}
            className="w-full"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Accepting invitation...
              </>
            ) : (
              'Accept Invitation & Join Organization'
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
