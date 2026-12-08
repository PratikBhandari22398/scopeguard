'use client';

import * as React from 'react';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';
import { MobileNavDrawer } from './mobile-nav-drawer';
import type {
  OrganizationMembershipSummary,
  UserProfileSummary,
} from '@/lib/auth/session';

export function AppShell({
  children,
  user,
  memberships,
  activeOrganization,
}: {
  children: React.ReactNode;
  user: UserProfileSummary;
  memberships: OrganizationMembershipSummary[];
  activeOrganization: OrganizationMembershipSummary;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  return (
    <div className="flex min-h-dvh bg-canvas text-charcoal">
      <Sidebar activeOrganization={activeOrganization} />
      <MobileNavDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        memberships={memberships}
        activeOrganization={activeOrganization}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          mobileMenuOpen={mobileMenuOpen}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          user={user}
          memberships={memberships}
          activeOrganization={activeOrganization}
        />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
