import { History, MessagesSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DemoBanner } from '@/components/shared/demo-banner';
import { DECISION_STATUS_META } from '@/lib/constants/statuses';
import { DEMO_DECISIONS } from '@/lib/data/demo-data';
import { formatDateShort } from '@/lib/utils/format';

export function DecisionsView() {
  return (
    <div className="space-y-6">
      <DemoBanner
        title="Decision Memory Timeline (Preview)"
        description="Chronological decision records prevent forgotten agreements and surface contradictions against newer client requests."
      />

      <Card>
        <CardHeader className="border-b border-beige">
          <CardTitle className="flex items-center gap-2">
            <History className="h-4 w-4 text-olive" aria-hidden="true" />
            Chronological Decision Ledger (Sample)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <ol className="relative space-y-6 border-l border-beige pl-6">
            {DEMO_DECISIONS.map((decision) => {
              const meta = DECISION_STATUS_META[decision.status];
              return (
                <li key={decision.id} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-surface bg-olive"
                  />
                  <div className="rounded-xl border border-beige bg-canvas p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                      <span className="text-xs text-muted">
                        {formatDateShort(decision.decidedAt)}
                      </span>
                    </div>
                    <h2 className="mt-2 text-base font-semibold text-charcoal">
                      {decision.title}
                    </h2>
                    <p className="mt-1 text-sm text-graphite/90">{decision.rationale}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
                      <span>Owner: {decision.decidedByLabel ?? 'Unspecified'}</span>
                      <span className="inline-flex items-center gap-1">
                        <MessagesSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        Source: {decision.meetingTitle ?? 'Sample meeting'}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
