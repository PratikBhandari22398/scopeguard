'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { ScopeGuardLogo } from '@/components/shared/scope-guard-logo';
import { Badge } from '@/components/ui/badge';
import { DASHBOARD_NAV_ITEMS } from '@/config/app.config';
import type { OrganizationMembershipSummary } from '@/lib/auth/session';
import { cn } from '@/lib/utils/cn';
import { NAV_ICON_MAP } from './nav-icons';

export function Sidebar({
  activeOrganization,
}: {
  activeOrganization: OrganizationMembershipSummary;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);

  const visibleNavItems = React.useMemo(() => {
    if (activeOrganization.role === 'viewer') {
      return DASHBOARD_NAV_ITEMS.filter((item) => item.href !== '/settings');
    }
    return DASHBOARD_NAV_ITEMS;
  }, [activeOrganization.role]);

  return (
    <aside
      className={cn(
        'hidden shrink-0 flex-col border-r-2 border-charcoal bg-surface transition-[width] duration-200 lg:flex',
        collapsed ? 'w-20' : 'w-68',
      )}
    >
      <div className="flex h-16 items-center justify-between gap-2 border-b-2 border-charcoal px-4">
        <Link href="/dashboard" className="min-w-0">
          <ScopeGuardLogo compact={collapsed} />
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-charcoal/80 bg-canvas text-charcoal hover:bg-lavender cursor-pointer"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-4">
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
                  title={collapsed ? item.label : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-all',
                    collapsed ? 'justify-center px-2' : '',
                    isActive
                      ? 'border-2 border-charcoal bg-lavender text-charcoal shadow-editorial-sm'
                      : 'border-2 border-transparent text-graphite hover:border-charcoal/30 hover:bg-ivory hover:text-charcoal',
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      isActive ? 'text-charcoal' : 'text-muted',
                    )}
                    aria-hidden="true"
                  />
                  {!collapsed ? <span className="truncate">{item.label}</span> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t-2 border-charcoal p-3">
        <div
          className={cn(
            'rounded-xl border-2 border-charcoal bg-ivory p-3 shadow-editorial-sm',
            collapsed ? 'flex justify-center p-2' : '',
          )}
        >
          {collapsed ? (
            <span
              className="font-mono text-xs font-extrabold uppercase text-charcoal"
              title={`${activeOrganization.name} (${activeOrganization.role})`}
            >
              {activeOrganization.name.slice(0, 2).toUpperCase()}
            </span>
          ) : (
            <>
              <p className="truncate text-xs font-bold text-charcoal">
                {activeOrganization.name}
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <Badge
                  tone={activeOrganization.role === 'viewer' ? 'beige' : 'sage'}
                  className="capitalize"
                >
                  {activeOrganization.role}
                </Badge>
                <span className="font-mono text-[10px] uppercase text-muted">
                  Active Org
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
