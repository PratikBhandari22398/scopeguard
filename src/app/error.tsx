'use client';

import { ErrorState } from '@/components/shared/error-state';

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-12"
    >
      <div className="w-full max-w-lg">
        <ErrorState
          title="Unable to render ScopeGuard view"
          description={error.message || 'An unexpected error occurred. Please try again.'}
          onRetry={reset}
        />
      </div>
    </main>
  );
}
