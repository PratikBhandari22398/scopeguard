'use client';

import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'An unexpected error prevented this view from loading cleanly.',
  onRetry,
}: ErrorStateProps) {
  return (
    <Card role="alert" className="border-terracotta/50 bg-surface">
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-terracotta/40 bg-terracotta/15 text-charcoal">
          <AlertTriangle className="h-5 w-5 text-terracotta" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-charcoal">{title}</h2>
        <p className="mt-1.5 max-w-md text-sm text-muted">{description}</p>
        {onRetry ? (
          <div className="mt-5">
            <Button variant="outline" onClick={onRetry}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try again
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
