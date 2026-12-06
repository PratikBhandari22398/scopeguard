'use client';

import * as React from 'react';
import { HelpCircle, PencilLine, Save } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { DemoBanner } from '@/components/shared/demo-banner';
import {
  DEMO_CLARIFICATION_QUESTIONS,
  DEMO_DELIVERABLES,
  DEMO_PROJECTS,
  DEMO_REQUIREMENTS,
} from '@/lib/data/demo-data';
import { formatDateShort } from '@/lib/utils/format';

export function ProjectBriefView() {
  const sampleProject = DEMO_PROJECTS[0];
  const [overviewText, setOverviewText] = React.useState(
    sampleProject?.description ??
      'Sample living brief summarizing approved requirements, deliverables, and open questions.',
  );
  const [savedNotice, setSavedNotice] = React.useState(false);

  const missingRequirements = DEMO_REQUIREMENTS.filter(
    (r) => r.status === 'missing' || r.status === 'unclear',
  );

  return (
    <div className="space-y-6">
      <DemoBanner
        title="Living Project Brief (Editable Preview)"
        description="Edits here demonstrate the brief layout in local state. Export & persistent versioning arrive in Phase 7–8."
      />

      <Card>
        <CardHeader className="border-b border-beige">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <PencilLine className="h-4 w-4 text-olive" aria-hidden="true" />
                Project Overview — {sampleProject?.name}
              </CardTitle>
              <CardDescription>
                Client: {sampleProject?.clientName} · Sample editable overview block
              </CardDescription>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setSavedNotice(true)}>
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              Save Preview Draft
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 pt-4">
          <Textarea
            aria-label="Editable project brief overview"
            rows={3}
            value={overviewText}
            onChange={(e) => {
              setOverviewText(e.target.value);
              setSavedNotice(false);
            }}
          />
          {savedNotice ? (
            <p role="status" className="text-xs text-olive">
              Draft updated in local browser memory (database persistence pending Phase
              7).
            </p>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-beige">
            <CardTitle>Confirmed &amp; Active Requirements (Sample)</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-beige pt-2">
            {DEMO_REQUIREMENTS.map((req) => (
              <div key={req.id} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-muted">{req.code}</span>
                  <Badge tone="beige">{req.status}</Badge>
                </div>
                <p className="mt-1 text-sm font-medium text-charcoal">{req.title}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-beige">
            <CardTitle>Deliverables &amp; Target Deadlines (Sample)</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-beige pt-2">
            {DEMO_DELIVERABLES.map((del) => (
              <div key={del.id} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-charcoal">{del.title}</p>
                  <span className="text-xs text-muted">
                    Due {formatDateShort(del.dueDate)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted">{del.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-beige">
            <CardTitle>Missing &amp; Unclear Information</CardTitle>
            <CardDescription>
              Items flagged by ScopeGuard as lacking specification or evidence.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-4">
            {missingRequirements.map((req) => (
              <div
                key={req.id}
                className="rounded-lg border border-terracotta/40 bg-terracotta/10 p-3"
              >
                <p className="font-mono text-xs text-charcoal">{req.code}</p>
                <p className="text-sm font-medium text-charcoal">{req.title}</p>
                <p className="mt-0.5 text-xs text-graphite">{req.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-beige">
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-olive" aria-hidden="true" />
              Pending Client Clarification Questions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {DEMO_CLARIFICATION_QUESTIONS.map((q) => (
              <div key={q.id} className="rounded-lg border border-beige bg-canvas p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="olive">{q.status.replace(/_/g, ' ')}</Badge>
                </div>
                <p className="mt-2 text-sm font-medium text-charcoal">{q.question}</p>
                {q.context ? (
                  <p className="mt-1 text-xs text-muted">{q.context}</p>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
