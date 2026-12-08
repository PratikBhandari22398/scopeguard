import { cn } from '@/lib/utils/cn';

interface ScopeGuardLogoProps {
  compact?: boolean;
  subtitle?: string;
  className?: string;
}

export function ScopeGuardLogo({
  compact = false,
  subtitle = 'Scope Intelligence',
  className,
}: ScopeGuardLogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-3', className)}>
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-charcoal bg-lavender shadow-editorial-sm">
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          aria-hidden="true"
        >
          {/* Protected scope boundary frame */}
          <path
            d="M7 5.5H23L29 11.5V27.5C29 29.1569 27.6569 30.5 26 30.5H10C8.34315 30.5 7 29.1569 7 27.5V5.5Z"
            fill="#FFFFFF"
            stroke="#252724"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Folded document corner */}
          <path
            d="M23 5.5V11.5H29"
            fill="#DCE2D5"
            stroke="#252724"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Structured requirement lines */}
          <path
            d="M11.5 15.5H21.5"
            stroke="#252724"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M11.5 20H18"
            stroke="#8063BD"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Scope boundary check anchor */}
          <circle
            cx="23.5"
            cy="24"
            r="5"
            fill="#252724"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
          <path
            d="M21.4 24L22.9 25.5L25.8 22.6"
            stroke="#DCD1FA"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {!compact ? (
        <div className="min-w-0 leading-none">
          <span className="block truncate text-base font-extrabold tracking-tight text-charcoal">
            Scope<span className="text-deep-purple">Guard</span>
          </span>
          {subtitle ? (
            <span className="mt-0.5 block truncate font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
              {subtitle}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
