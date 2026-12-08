import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-24 w-full rounded-lg border-2 border-charcoal/80 bg-surface px-3.5 py-2.5 text-base text-charcoal placeholder:text-muted/80 transition-colors hover:border-charcoal focus-visible:border-deep-purple focus-visible:ring-2 focus-visible:ring-lavender disabled:cursor-not-allowed disabled:bg-ivory disabled:opacity-60 sm:text-sm',
        className,
      )}
      {...props}
    />
  );
});
Textarea.displayName = 'Textarea';
