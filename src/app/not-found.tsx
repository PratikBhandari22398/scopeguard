import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-dvh flex-col items-center justify-center bg-canvas px-4 text-center"
    >
      <p className="font-mono text-xs uppercase tracking-widest text-muted">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-charcoal">
        Workspace route not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted">
        The requested ScopeGuard page does not exist or has moved.
      </p>
      <div className="mt-6">
        <Link href="/dashboard">
          <Button>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return to Dashboard
          </Button>
        </Link>
      </div>
    </main>
  );
}
