import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { ScopeChangesView } from '@/components/scope-changes/scope-changes-view';

export const metadata: Metadata = {
  title: 'Scope Changes',
};

export default function ScopeChangesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Scope Changes"
        description="Compare incoming client requests against immutable approved baselines before delivery impact."
        status="scaffolded"
        statusLabel="UI Scaffolded · Phase 6"
      />
      <ScopeChangesView />
    </div>
  );
}
