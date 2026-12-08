import Link from 'next/link';
import { CheckCircle2, Lock, MessageSquareQuote } from 'lucide-react';
import { ScopeGuardLogo } from '@/components/shared/scope-guard-logo';
import { Badge } from '@/components/ui/badge';
import { APP_CONFIG } from '@/config/app.config';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-canvas bg-dot-grid px-4 py-8 sm:px-6 lg:py-12">
      <div className="mx-auto grid max-w-5xl items-center gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Left Editorial Brand Panel */}
        <div className="hidden space-y-6 rounded-2xl border-2 border-charcoal bg-surface p-8 shadow-editorial lg:col-span-6 lg:block">
          <Link href="/" className="inline-block">
            <ScopeGuardLogo subtitle="Project Memory" />
          </Link>

          <div className="space-y-3 pt-2">
            <Badge tone="lavender" className="font-mono text-[11px]">
              WORKSPACE ACCESS
            </Badge>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-charcoal">
              {APP_CONFIG.tagline}
            </h1>
            <p className="text-sm leading-relaxed text-graphite">
              Turn client meetings into verified requirements, track every decision with
              append-only history, and guard your approved scope baselines.
            </p>
          </div>

          <div className="space-y-3 border-t-2 border-dashed border-charcoal/20 pt-5">
            {[
              {
                icon: MessageSquareQuote,
                title: 'Verbatim Evidence Anchors',
                desc: 'Every extracted requirement links directly to speaker & timestamp.',
              },
              {
                icon: Lock,
                title: 'Protected Scope Baselines',
                desc: 'Compare incoming client requests against locked v1.0 baselines.',
              },
              {
                icon: CheckCircle2,
                title: 'Human Review First',
                desc: 'AI confidence never bypasses human or stakeholder approval.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border-2 border-charcoal bg-canvas p-3"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-charcoal bg-lavender">
                  <item.icon className="h-4 w-4 text-charcoal" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-bold text-charcoal">{item.title}</p>
                  <p className="text-xs text-muted">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Form Column */}
        <div className="mx-auto w-full max-w-md lg:col-span-6">
          <div className="mb-6 flex justify-center lg:hidden">
            <Link href="/">
              <ScopeGuardLogo subtitle="Project Memory" />
            </Link>
          </div>
          <main id="main-content" tabIndex={-1} className="w-full">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
