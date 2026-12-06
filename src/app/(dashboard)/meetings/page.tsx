import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { MeetingsView } from '@/components/meetings/meetings-view';

export const metadata: Metadata = {
  title: 'Meetings',
};

export default function MeetingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Meetings & Transcripts"
        description="Stage meeting transcripts for requirement extraction and decision memory."
        status="scaffolded"
        statusLabel="UI Scaffolded · Phase 3 Pipeline"
      />
      <MeetingsView />
    </div>
  );
}
