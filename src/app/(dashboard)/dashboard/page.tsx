import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { DashboardOverview } from '@/components/dashboard/dashboard-overview';

export const metadata: Metadata = {
  title: 'Dashboard',
};

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="ScopeGuard Overview"
        description="Welcome to the ScopeGuard workspace foundation. Review sample baselines, pending decisions, and scope alerts."
        status="scaffolded"
        statusLabel="UI Scaffolded · Demo Data"
      />
      <DashboardOverview />
    </div>
  );
}
