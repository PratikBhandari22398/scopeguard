import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { ProjectsView } from '@/components/projects/projects-view';

export const metadata: Metadata = {
  title: 'Projects',
};

export default function ProjectsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description="Manage client workspaces, track approved scope baselines, and stage new projects."
        status="scaffolded"
        statusLabel="UI Scaffolded · Phase 2 Persistence"
      />
      <ProjectsView />
    </div>
  );
}
