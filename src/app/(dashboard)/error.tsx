'use client';

import { ErrorState } from '@/components/shared/error-state';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="py-6">
      <ErrorState
        title="Workspace section error"
        description={
          error.message || 'An error occurred while loading this workspace view.'
        }
        onRetry={reset}
      />
    </div>
  );
}
