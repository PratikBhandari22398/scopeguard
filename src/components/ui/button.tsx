import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

export const buttonVariants = cva(
  'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold tracking-tight transition-all duration-150 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:translate-x-[1px] active:translate-y-[1px] active:shadow-none',
  {
    variants: {
      variant: {
        default:
          'border-2 border-charcoal bg-charcoal text-surface shadow-editorial-sm hover:bg-ink hover:-translate-y-0.5 px-4 py-2',
        secondary:
          'border-2 border-charcoal bg-canvas text-charcoal shadow-editorial-sm hover:bg-ivory hover:-translate-y-0.5 px-4 py-2',
        accent:
          'border-2 border-charcoal bg-lavender text-charcoal shadow-editorial-sm hover:bg-lavender/85 hover:-translate-y-0.5 px-4 py-2',
        outline:
          'border-2 border-charcoal bg-surface text-charcoal shadow-editorial-sm hover:bg-ivory hover:-translate-y-0.5 px-4 py-2',
        ghost:
          'border-2 border-transparent text-graphite hover:border-charcoal/20 hover:bg-ivory hover:text-charcoal px-3 py-2',
        terracotta:
          'border-2 border-charcoal bg-terracotta/25 text-charcoal shadow-editorial-sm hover:bg-terracotta/35 px-4 py-2',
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
