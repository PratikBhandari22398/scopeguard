'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { DASHBOARD_NAV_ITEMS } from '@/config/app.config';

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split('/').filter(Boolean);
  const currentNav = DASHBOARD_NAV_ITEMS.find((item) => item.href === pathname);

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
      <Link
        href="/dashboard"
        className="text-muted transition-colors hover:text-charcoal"
      >
        Workspace
      </Link>
      {segments.length > 0 ? (
        <>
          <ChevronRight className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
          <span className="font-medium text-charcoal">
            {currentNav?.label ?? segments[segments.length - 1]?.replace(/-/g, ' ')}
          </span>
        </>
      ) : null}
    </nav>
  );
}
