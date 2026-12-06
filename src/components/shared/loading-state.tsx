import { Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface LoadingStateProps {
  title?: string;
  description?: string;
}

export function LoadingState({
  title = 'Loading workspace data',
  description = 'Preparing ScopeGuard view...',
}: LoadingStateProps) {
  return (
    <Card role="status" aria-live="polite" className="bg-surface">
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full border border-beige bg-ivory text-olive">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        </div>
        <p className="mt-4 text-sm font-medium text-charcoal">{title}</p>
        <p className="mt-1 text-xs text-muted">{description}</p>
      </CardContent>
    </Card>
  );
}
