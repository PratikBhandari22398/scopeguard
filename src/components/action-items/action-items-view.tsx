import { Calendar, CheckSquare, User } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DemoBanner } from '@/components/shared/demo-banner';
import { ACTION_ITEM_STATUS_META } from '@/lib/constants/statuses';
import { DEMO_ACTION_ITEMS } from '@/lib/data/demo-data';
import { formatDateShort } from '@/lib/utils/format';

export function ActionItemsView() {
  return (
    <div className="space-y-6">
      <DemoBanner
        title="Action Items & Follow-Ups (Preview)"
        description="Tracks meeting follow-ups, placeholder assignees, due dates, and linked requirements."
      />

      <Card>
        <CardHeader className="border-b border-beige">
          <CardTitle className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-olive" aria-hidden="true" />
            Project Action Queue (Sample)
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-beige pt-2">
          {DEMO_ACTION_ITEMS.map((item) => {
            const meta = ACTION_ITEM_STATUS_META[item.status];
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-muted">
                      {item.requirementCode ?? 'General'}
                    </span>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>
                  <p className="font-medium text-charcoal">{item.title}</p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                    {item.assigneeName ?? 'Unassigned'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    Due {formatDateShort(item.dueDate)}
                  </span>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
