'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { APP_CONFIG, DASHBOARD_NAV_ITEMS } from '@/config/app.config';
import type { OrganizationMembershipSummary } from '@/lib/auth/session';
import { cn } from '@/lib/utils/cn';
import { NAV_ICON_MAP } from './nav-icons';

export function Sidebar({
  activeOrganization,
}: {
  activeOrganization: OrganizationMembershipSummary;
}) {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-beige bg-surface lg:flex">
      <div className="flex h-16 items-center gap-3 border-b border-beige px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-charcoal text-surface">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-tight text-charcoal">
            {APP_CONFIG.name}
          </p>
          <p className="truncate text-xs text-muted">Scope Intelligence</p>
        </div>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const Icon = NAV_ICON_MAP[item.iconName];
            const isActive =
              pathname === item.href ||
              (item.href !== '/dashboard' && pathname.startsWith(`${item.href}/`));

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'border border-beige bg-ivory text-charcoal'
                      : 'text-graphite hover:bg-ivory/70 hover:text-charcoal',
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0',
                      isActive ? 'text-charcoal' : 'text-muted',
                    )}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-beige p-4">
        <div className="rounded-lg border border-beige bg-ivory/70 p-3">
          <p className="truncate text-xs font-medium text-charcoal">
            {activeOrganization.name}
          </p>
          <p className="mt-0.5 text-xs capitalize text-muted">
            Role: {activeOrganization.role}
          </p>
        </div>
      </div>
    </aside>
  );
}
