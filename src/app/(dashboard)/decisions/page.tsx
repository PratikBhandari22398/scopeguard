import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { DecisionsView } from '@/components/decisions/decisions-view';

export const metadata: Metadata = {
  title: 'Decision Memory',
};

export default function DecisionsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Decision Memory"
        description="Chronological record of client decisions, rationales, and superseded commitments."
        status="scaffolded"
        statusLabel="UI Scaffolded · Phase 5"
      />
      <DecisionsView />
    </div>
  );
}
