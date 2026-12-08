import { Badge } from '@/components/ui/badge';
import type { FeatureImplementationStatus } from '@/config/app.config';

export function FeatureStatusPill({
  status,
  labelOverride,
}: {
  status: FeatureImplementationStatus;
  labelOverride?: string;
}) {
  if (status === 'implemented') {
    return <Badge tone="lavender">{labelOverride ?? 'Implemented'}</Badge>;
  }
  if (status === 'planned') {
    return <Badge tone="terracotta">{labelOverride ?? 'Planned · Not Connected'}</Badge>;
  }
  return <Badge tone="olive">{labelOverride ?? 'UI Scaffolded'}</Badge>;
}
