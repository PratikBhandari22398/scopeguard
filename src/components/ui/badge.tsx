import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md border-[1.5px] px-2.5 py-0.5 text-xs font-semibold tracking-tight',
  {
    variants: {
      tone: {
        lavender: 'border-charcoal bg-lavender text-charcoal',
        purple: 'border-charcoal bg-purple text-surface',
        sage: 'border-charcoal/80 bg-sage text-charcoal',
        olive: 'border-charcoal/80 bg-olive/20 text-charcoal',
        beige: 'border-charcoal/70 bg-ivory text-charcoal',
        terracotta: 'border-charcoal bg-terracotta/25 text-charcoal',
        charcoal: 'border-charcoal bg-charcoal text-surface',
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
