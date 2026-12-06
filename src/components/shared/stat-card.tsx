import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface StatCardProps {
  label: string;
  value: string | number;
  hint: string;
  icon: LucideIcon;
  accent?: 'sage' | 'olive' | 'terracotta' | 'beige';
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'beige',
}: StatCardProps) {
  const accentBg = {
    sage: 'bg-sage/60 text-charcoal',
    olive: 'bg-olive/15 text-charcoal',
    terracotta: 'bg-terracotta/15 text-charcoal',
    beige: 'bg-ivory text-charcoal',
  }[accent];

  return (
    <Card className="transition-colors hover:border-olive/50">
      <CardContent className="pt-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">
              {label}
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-charcoal">
              {value}
            </p>
            <p className="mt-1 text-xs text-muted">{hint}</p>
          </div>
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-beige ${accentBg}`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
