'use client';

import { Menu, User } from 'lucide-react';
import Link from 'next/link';
import { Breadcrumbs } from './breadcrumbs';
import { Badge } from '@/components/ui/badge';

interface TopbarProps {
  onOpenMobileMenu: () => void;
  mobileMenuOpen: boolean;
}

export function Topbar({ onOpenMobileMenu, mobileMenuOpen }: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-beige bg-surface/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3">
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

      <div className="flex items-center gap-3">
        <Badge tone="beige" className="hidden sm:inline-flex">
          Phase 1 · Demo Preview
        </Badge>
        <Link
          href="/settings"
          className="flex min-h-10 items-center gap-2.5 rounded-lg border border-beige bg-canvas px-3 py-1.5 text-sm transition-colors hover:bg-ivory"
          aria-label="Workspace profile placeholder (Auth not connected)"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sage text-charcoal">
            <User className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="hidden text-xs font-medium text-charcoal sm:inline">
            Workspace Member (Placeholder)
          </span>
        </Link>
      </div>
    </header>
  );
}
