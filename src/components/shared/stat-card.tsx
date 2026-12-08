import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface StatCardProps {
  label: string;
  value: string | number;
  hint: string;
  icon: LucideIcon;
  accent?: 'sage' | 'olive' | 'terracotta' | 'beige' | 'lavender';
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'lavender',
}: StatCardProps) {
  const accentBg = {
    lavender: 'bg-lavender text-charcoal',
    sage: 'bg-sage text-charcoal',
    olive: 'bg-olive/25 text-charcoal',
    terracotta: 'bg-terracotta/25 text-charcoal',
    beige: 'bg-ivory text-charcoal',
  }[accent];

  return (
    <Card className="transition-transform duration-150 hover:-translate-y-0.5">
      <CardContent className="pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              {label}
            </p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-charcoal">
              {value}
            </p>
            <p className="mt-1 text-xs text-muted">{hint}</p>
          </div>
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border-2 border-charcoal shadow-editorial-sm ${accentBg}`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
