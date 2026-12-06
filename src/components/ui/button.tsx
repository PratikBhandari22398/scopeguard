import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

export const buttonVariants = cva(
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-charcoal text-surface hover:bg-graphite px-4 py-2',
        secondary:
          'bg-ivory text-charcoal border border-beige hover:bg-beige/60 px-4 py-2',
        outline: 'border border-beige bg-surface text-charcoal hover:bg-ivory px-4 py-2',
        ghost: 'text-graphite hover:bg-ivory hover:text-charcoal px-3 py-2',
        terracotta:
          'bg-terracotta/15 text-charcoal border border-terracotta/40 hover:bg-terracotta/25 px-4 py-2',
      },
      size: {
        default: 'min-h-10 px-4 py-2',
        sm: 'min-h-9 px-3 text-xs',
        lg: 'min-h-11 px-5 text-sm',
        icon: 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';
