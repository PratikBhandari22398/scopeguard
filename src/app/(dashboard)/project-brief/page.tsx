import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { ProjectBriefView } from '@/components/shared/project-brief-view';

export const metadata: Metadata = {
  title: 'Project Brief',
};

export default function ProjectBriefPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Living Project Brief"
        description="Structured brief uniting project overview, requirements, deliverables, missing information, and client questions."
        status="scaffolded"
        statusLabel="UI Scaffolded · Phase 7"
      />
      <ProjectBriefView />
    </div>
  );
}
