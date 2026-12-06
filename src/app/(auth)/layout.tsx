import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { APP_CONFIG } from '@/config/app.config';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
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
      <main id="main-content" tabIndex={-1} className="w-full max-w-md">
        {children}
      </main>
    </div>
  );
}
