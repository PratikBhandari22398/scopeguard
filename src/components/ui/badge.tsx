import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium tracking-tight',
  {
    variants: {
      tone: {
        sage: 'border-olive/30 bg-sage/75 text-charcoal',
        olive: 'border-olive/40 bg-olive/15 text-graphite',
        beige: 'border-beige bg-ivory text-graphite',
        terracotta: 'border-terracotta/45 bg-terracotta/15 text-charcoal',
        charcoal: 'border-charcoal/20 bg-charcoal text-surface',
      },
    },
    defaultVariants: {
      tone: 'beige',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
