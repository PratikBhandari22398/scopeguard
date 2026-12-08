'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Building2, X } from 'lucide-react';
import { ScopeGuardLogo } from '@/components/shared/scope-guard-logo';
import { DASHBOARD_NAV_ITEMS } from '@/config/app.config';
import type { OrganizationMembershipSummary } from '@/lib/auth/session';
import { cn } from '@/lib/utils/cn';
import { NAV_ICON_MAP } from './nav-icons';

interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
  memberships?: OrganizationMembershipSummary[];
  activeOrganization?: OrganizationMembershipSummary;
}

export function MobileNavDrawer({
  open,
  onClose,
  memberships = [],
  activeOrganization,
}: MobileNavDrawerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const [switchingOrg, setSwitchingOrg] = React.useState(false);

  const visibleNavItems = React.useMemo(() => {
    if (activeOrganization?.role === 'viewer') {
      return DASHBOARD_NAV_ITEMS.filter((item) => item.href !== '/settings');
    }
    return DASHBOARD_NAV_ITEMS;
  }, [activeOrganization?.role]);

  const handleOrgSwitch = async (organizationId: string) => {
    if (!activeOrganization || organizationId === activeOrganization.organizationId) {
      return;
    }
    setSwitchingOrg(true);
    try {
      const response = await fetch('/api/organizations/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ organizationId }),
      });
      if (response.ok) {
        dialogRef.current?.close();
        router.refresh();
      }
    } finally {
      setSwitchingOrg(false);
    }
  };

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    const handleBackdropClick = (event: MouseEvent) => {
      if (event.target === dialog) {
        dialog.close();
      }
    };
    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('click', handleBackdropClick);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('click', handleBackdropClick);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      id="mobile-nav-drawer"
      aria-label="Mobile navigation"
      className="m-0 h-dvh max-h-dvh w-[min(85vw,21rem)] border-r-2 border-charcoal bg-canvas p-0 text-charcoal shadow-editorial"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center justify-between border-b-2 border-charcoal bg-surface px-4">
          <Link href="/dashboard" onClick={() => dialogRef.current?.close()}>
            <ScopeGuardLogo subtitle="" />
          </Link>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border-2 border-charcoal bg-ivory text-charcoal hover:bg-lavender cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Mobile primary" className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1.5">
            {visibleNavItems.map((item) => {
              const Icon = NAV_ICON_MAP[item.iconName];
              const isActive =
                pathname === item.href ||
                (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => dialogRef.current?.close()}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(
                      'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                      isActive
                        ? 'border-2 border-charcoal bg-lavender text-charcoal shadow-editorial-sm'
                        : 'border-2 border-transparent text-graphite hover:border-charcoal/30 hover:bg-surface hover:text-charcoal',
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-charcoal" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {activeOrganization ? (
          <div className="border-t-2 border-charcoal bg-surface p-4">
            <div className="space-y-2 rounded-xl border-2 border-charcoal bg-ivory p-3 shadow-editorial-sm">
              <div className="flex items-center gap-2">
                <Building2
                  className="h-4 w-4 shrink-0 text-deep-purple"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-charcoal">
                    {activeOrganization.name}
                  </p>
                  <p className="font-mono text-[11px] capitalize text-muted">
                    Role: {activeOrganization.role}
                  </p>
                </div>
              </div>
              {memberships.length > 1 ? (
                <select
                  aria-label="Switch active organization"
                  value={activeOrganization.organizationId}
                  disabled={switchingOrg}
                  onChange={(e) => void handleOrgSwitch(e.target.value)}
                  className="min-h-9 w-full rounded-lg border-2 border-charcoal bg-surface px-2.5 py-1 text-xs font-semibold text-charcoal"
                >
                  {memberships.map((org) => (
                    <option key={org.organizationId} value={org.organizationId}>
                      {org.name} ({org.role})
                    </option>
                  ))}
                </select>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
