import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { DeliverablesView } from '@/components/deliverables/deliverables-view';

export const metadata: Metadata = {
  title: 'Deliverables',
};

export default function DeliverablesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Deliverables & Acceptance Criteria"
        description="Verify project deliverables against requirement-linked acceptance criteria."
        status="scaffolded"
        statusLabel="UI Scaffolded · Phase 7"
      />
      <DeliverablesView />
    </div>
  );
}
