import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => {
  return (
    <select
      ref={ref}
      className={cn(
        'flex min-h-11 w-full rounded-lg border-2 border-charcoal/80 bg-surface px-3.5 py-2 text-base text-charcoal transition-colors hover:border-charcoal focus-visible:border-deep-purple focus-visible:ring-2 focus-visible:ring-lavender disabled:cursor-not-allowed disabled:bg-ivory disabled:opacity-60 sm:text-sm',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
});
Select.displayName = 'Select';
