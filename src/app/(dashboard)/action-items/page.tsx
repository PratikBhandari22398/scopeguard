import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { ActionItemsView } from '@/components/action-items/action-items-view';

export const metadata: Metadata = {
  title: 'Action Items',
};

export default function ActionItemsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Action Items"
        description="Follow-up tasks, owners, due dates, and requirement linkages."
        status="scaffolded"
        statusLabel="UI Scaffolded · Phase 7"
      />
      <ActionItemsView />
    </div>
  );
}
