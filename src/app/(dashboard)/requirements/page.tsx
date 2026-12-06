import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { RequirementsView } from '@/components/requirements/requirements-view';

export const metadata: Metadata = {
  title: 'Requirements',
};

export default function RequirementsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Requirements Registry"
        description="Structured requirements separating AI confidence, verbatim evidence, human review, and client approval."
        status="scaffolded"
        statusLabel="UI Scaffolded · Phase 4"
      />
      <RequirementsView />
    </div>
  );
}
