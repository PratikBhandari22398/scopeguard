import { FeatureStatusPill } from '@/components/shared/feature-status-pill';
import type { FeatureImplementationStatus } from '@/config/app.config';

interface PageHeaderProps {
  title: string;
  description: string;
  status?: FeatureImplementationStatus;
  statusLabel?: string;
  actions?: React.ReactNode;
}

export function PageHeader({
  title,
  description,
  status = 'implemented',
  statusLabel,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 border-b-2 border-charcoal pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-extrabold tracking-tight text-charcoal sm:text-3xl">
            {title}
          </h1>
          {status !== 'implemented' ? (
            <FeatureStatusPill status={status} labelOverride={statusLabel} />
          ) : null}
        </div>
        <p className="max-w-2xl text-sm leading-relaxed text-muted">{description}</p>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
