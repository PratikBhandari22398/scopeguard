import { LoadingState } from '@/components/shared/loading-state';

export default function DashboardLoading() {
  return (
    <div className="py-6">
      <LoadingState
        title="Loading ScopeGuard workspace"
        description="Preparing layout and preview records..."
      />
    </div>
  );
}
