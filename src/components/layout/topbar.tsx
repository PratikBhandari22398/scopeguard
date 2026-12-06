'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Building2,
  ChevronDown,
  LogOut,
  Menu,
  Settings,
  User,
  Users,
} from 'lucide-react';
import { Breadcrumbs } from './breadcrumbs';
import { Badge } from '@/components/ui/badge';
import type {
  OrganizationMembershipSummary,
  UserProfileSummary,
} from '@/lib/auth/session';

interface TopbarProps {
  onOpenMobileMenu: () => void;
  mobileMenuOpen: boolean;
  user: UserProfileSummary;
  memberships: OrganizationMembershipSummary[];
  activeOrganization: OrganizationMembershipSummary;
}

export function Topbar({
  onOpenMobileMenu,
  mobileMenuOpen,
  user,
  memberships,
  activeOrganization,
}: TopbarProps) {
  const router = useRouter();
  const [switchingOrg, setSwitchingOrg] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);
  const userMenuRef = React.useRef<HTMLDetailsElement>(null);

  const handleOrgSwitch = async (organizationId: string) => {
    if (organizationId === activeOrganization.organizationId) return;
    setSwitchingOrg(true);
    try {
      const response = await fetch('/api/organizations/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId }),
      });
      if (response.ok) {
        router.refresh();
      }
    } finally {
      setSwitchingOrg(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      if (userMenuRef.current) userMenuRef.current.open = false;
      router.push('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const displayName = user.fullName?.trim() || user.email;

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-beige bg-surface/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-drawer"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-beige bg-canvas text-charcoal hover:bg-ivory lg:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>
        <Breadcrumbs />
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {memberships.length > 1 ? (
          <div className="hidden items-center gap-1.5 sm:flex">
            <Building2 className="h-4 w-4 text-olive" aria-hidden="true" />
            <label htmlFor="org-switcher" className="visually-hidden">
              Switch active organization
            </label>
            <select
              id="org-switcher"
              value={activeOrganization.organizationId}
              disabled={switchingOrg}
              onChange={(e) => handleOrgSwitch(e.target.value)}
              className="min-h-9 rounded-lg border border-beige bg-canvas px-2.5 py-1 text-xs font-medium text-charcoal hover:border-olive/60"
            >
              {memberships.map((org) => (
                <option key={org.organizationId} value={org.organizationId}>
                  {org.name} ({org.role})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <Badge tone="beige" className="hidden sm:inline-flex">
            <Building2 className="h-3 w-3 text-olive" aria-hidden="true" />
            {activeOrganization.name}
          </Badge>
        )}

        <details ref={userMenuRef} className="relative">
          <summary className="flex min-h-10 list-none items-center gap-2 rounded-lg border border-beige bg-canvas px-3 py-1.5 text-sm transition-colors hover:bg-ivory cursor-pointer">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sage text-charcoal">
              <User className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <span className="hidden max-w-36 truncate text-xs font-medium text-charcoal sm:inline">
              {displayName}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
          </summary>

          <div className="absolute right-0 mt-2 w-64 rounded-xl border border-beige bg-surface p-2 shadow-lg">
            <div className="border-b border-beige px-3 py-2.5">
              <p className="truncate text-sm font-medium text-charcoal">{displayName}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
              <p className="mt-1 text-xs text-graphite">
                Org: <span className="font-medium">{activeOrganization.name}</span> ·{' '}
                <span className="capitalize">{activeOrganization.role}</span>
              </p>
            </div>

            <div className="space-y-1 py-1.5">
              <Link
                href="/settings/profile"
                onClick={() => {
                  if (userMenuRef.current) userMenuRef.current.open = false;
                }}
                className="flex min-h-9 items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-medium text-charcoal hover:bg-ivory"
              >
                <User className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                Profile settings
              </Link>
              <Link
                href="/settings/team"
                onClick={() => {
                  if (userMenuRef.current) userMenuRef.current.open = false;
                }}
                className="flex min-h-9 items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-medium text-charcoal hover:bg-ivory"
              >
                <Users className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                Team management
              </Link>
              <Link
                href="/settings"
                onClick={() => {
                  if (userMenuRef.current) userMenuRef.current.open = false;
                }}
                className="flex min-h-9 items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-medium text-charcoal hover:bg-ivory"
              >
                <Settings className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                Workspace settings
              </Link>
            </div>

            <div className="border-t border-beige pt-1.5">
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex min-h-9 w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-xs font-medium text-terracotta hover:bg-terracotta/10 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                {loggingOut ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          </div>
        </details>
      </div>
    </header>
  );
}
