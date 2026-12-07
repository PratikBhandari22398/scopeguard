import { redirect } from 'next/navigation';
import { AppShell } from '@/components/layout/app-shell';
import { MembershipLookupErrorPanel } from '@/components/organizations/membership-lookup-error';
import { getServerAuthContext } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await getServerAuthContext();

  if (!auth.configured || !auth.user) {
    redirect('/login');
  }

  if (auth.membershipLookupError) {
    return (
      <MembershipLookupErrorPanel
        error={auth.membershipLookupError}
        retryHref="/dashboard"
      />
    );
  }

  if (!auth.activeOrganization || auth.memberships.length === 0) {
    redirect('/onboarding');
  }

  return (
    <AppShell
      user={auth.user}
      memberships={auth.memberships}
      activeOrganization={auth.activeOrganization}
    >
      {children}
    </AppShell>
  );
}
