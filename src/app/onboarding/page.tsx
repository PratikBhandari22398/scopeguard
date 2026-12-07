import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { MembershipLookupErrorPanel } from '@/components/organizations/membership-lookup-error';
import { OnboardingForm } from '@/components/organizations/onboarding-form';
import { APP_CONFIG } from '@/config/app.config';
import { getServerAuthContext } from '@/lib/auth/session';

export const metadata: Metadata = {
  title: 'Organization Onboarding',
};

export const dynamic = 'force-dynamic';

export default async function OnboardingPage() {
  const auth = await getServerAuthContext();

  if (!auth.configured || !auth.user) {
    redirect('/login?next=/onboarding');
  }

  if (auth.membershipLookupError) {
    return (
      <MembershipLookupErrorPanel
        error={auth.membershipLookupError}
        retryHref="/onboarding"
      />
    );
  }

  if (auth.memberships.length > 0) {
    redirect('/dashboard');
  }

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
        <OnboardingForm userEmail={auth.user.email} />
      </main>
    </div>
  );
}
