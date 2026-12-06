import { CheckCircle2, Circle, PackageCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { DemoBanner } from '@/components/shared/demo-banner';
import { APPROVAL_STATUS_META } from '@/lib/constants/statuses';
import { DEMO_DELIVERABLES } from '@/lib/data/demo-data';
import { formatDateShort } from '@/lib/utils/format';

export function DeliverablesView() {
  return (
    <div className="space-y-6">
      <DemoBanner
        title="Deliverables & Acceptance Criteria (Preview)"
        description="Links committed deliverables back to requirements and verifiable acceptance criteria."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {DEMO_DELIVERABLES.map((deliverable) => {
          const approvalMeta = APPROVAL_STATUS_META[deliverable.approvalStatus];
          return (
            <Card key={deliverable.id}>
              <CardHeader className="border-b border-beige">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <PackageCheck className="h-4 w-4 text-olive" aria-hidden="true" />
                    <span className="font-mono text-xs text-muted">
                      {deliverable.requirementCode ?? 'Unlinked'}
                    </span>
                  </div>
                  <Badge tone={approvalMeta.tone}>{approvalMeta.label}</Badge>
                </div>
                <CardTitle className="mt-2">{deliverable.title}</CardTitle>
                <CardDescription>
                  {deliverable.description} · Target due{' '}
                  {formatDateShort(deliverable.dueDate)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Acceptance Criteria
                </p>
                <ul className="space-y-2">
                  {deliverable.acceptanceCriteria.map((criterion) => (
                    <li
                      key={criterion.id}
                      className="flex items-start gap-2.5 rounded-lg border border-beige bg-canvas p-3 text-sm"
                    >
                      {criterion.isMet ? (
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-olive"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="mt-0.5 h-4 w-4 shrink-0 text-muted"
                          aria-hidden="true"
                        />
                      )}
                      <span className="text-charcoal">{criterion.statement}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
