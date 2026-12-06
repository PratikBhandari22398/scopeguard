import Link from 'next/link';
import type { Metadata } from 'next';
import { ShieldCheck } from 'lucide-react';
import { AcceptInvitePanel } from '@/components/organizations/accept-invite-panel';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { APP_CONFIG } from '@/config/app.config';
import { getServerAuthContext } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Accept Invitation',
};

export const dynamic = 'force-dynamic';

export default async function AcceptInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const auth = await getServerAuthContext();
  const nextPath = `/invite/${encodeURIComponent(token)}`;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 py-12">
      <Link
        href="/"
        className="mb-8 flex items-center gap-2.5 text-charcoal hover:opacity-85"
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-charcoal text-surface">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-sm font-semibold tracking-tight">{APP_CONFIG.name}</p>
          <p className="text-xs text-muted">{APP_CONFIG.tagline}</p>
        </div>
      </Link>

      <main id="main-content" tabIndex={-1} className="flex w-full justify-center">
        {!auth.configured ? (
          <Card className="w-full max-w-md">
            <CardHeader className="border-b border-beige">
              <Badge tone="terracotta" className="w-fit">
                Setup Required
              </Badge>
              <CardTitle className="mt-2">Supabase Not Configured</CardTitle>
              <CardDescription>
                Configure NEXT_PUBLIC_SUPABASE_URL and
                NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local before accepting
                invitations.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : !auth.user ? (
          <Card className="w-full max-w-md">
            <CardHeader className="border-b border-beige">
              <Badge tone="olive" className="w-fit">
                Invitation Ready
              </Badge>
              <CardTitle className="mt-2">Sign in to accept your invitation</CardTitle>
              <CardDescription>
                Sign in or create an account with the invited email address to join the
                organization.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5 pt-5">
              <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>
                <Button className="w-full">Sign in to Accept</Button>
              </Link>
              <Link href={`/register?next=${encodeURIComponent(nextPath)}`}>
                <Button variant="outline" className="w-full">
                  Create Account
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <AcceptInvitePanel token={token} userEmail={auth.user.email} />
        )}
      </main>
    </div>
  );
}
