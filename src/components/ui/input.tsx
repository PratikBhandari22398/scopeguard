import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={cn(
        'flex min-h-11 w-full rounded-lg border border-beige bg-surface px-3.5 py-2 text-base text-charcoal placeholder:text-muted/80 transition-colors hover:border-olive/60 focus-visible:border-charcoal disabled:cursor-not-allowed disabled:bg-ivory disabled:opacity-60 sm:text-sm',
        className,
      )}
      {...props}
    />
  );
});
Input.displayName = 'Input';
