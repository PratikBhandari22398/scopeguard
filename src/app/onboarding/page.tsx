import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Building2, ShieldCheck } from 'lucide-react';
import { MembershipLookupErrorPanel } from '@/components/organizations/membership-lookup-error';
import { OnboardingForm } from '@/components/organizations/onboarding-form';
import { ScopeGuardLogo } from '@/components/shared/scope-guard-logo';
import { Badge } from '@/components/ui/badge';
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
    <div className="min-h-dvh bg-canvas bg-dot-grid px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto grid max-w-5xl items-start gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="hidden space-y-5 rounded-2xl border-2 border-charcoal bg-lavender/45 p-7 shadow-editorial lg:col-span-5 lg:block">
          <Link href="/" className="inline-block">
            <ScopeGuardLogo subtitle="Workspace Setup" />
          </Link>
          <Badge tone="charcoal" className="font-mono text-[11px]">
            STEP 1 · ORGANIZATION
          </Badge>
          <h1 className="text-2xl font-extrabold tracking-tight text-charcoal">
            Create your agency or team workspace.
          </h1>
          <p className="text-sm leading-relaxed text-graphite">
            Your organization isolates projects, transcripts, requirements, decisions, and
            scope baselines with PostgreSQL Row-Level Security.
          </p>
          <div className="space-y-2.5 pt-2 text-xs text-charcoal">
            <div className="flex items-center gap-2 rounded-lg border-2 border-charcoal bg-surface p-2.5 font-semibold">
              <Building2 className="h-4 w-4 text-deep-purple" aria-hidden="true" />
              Unique workspace URL slug
            </div>
            <div className="flex items-center gap-2 rounded-lg border-2 border-charcoal bg-surface p-2.5 font-semibold">
              <ShieldCheck className="h-4 w-4 text-deep-purple" aria-hidden="true" />
              Owner permissions & team invitations
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-xl lg:col-span-7">
          <div className="mb-6 flex justify-center lg:hidden">
            <Link href="/">
              <ScopeGuardLogo subtitle="Workspace Setup" />
            </Link>
          </div>
          <main id="main-content" tabIndex={-1} className="w-full">
            <OnboardingForm userEmail={auth.user.email} />
          </main>
        </div>
      </div>
    </div>
  );
}
