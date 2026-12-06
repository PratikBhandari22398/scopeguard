import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/page-header';
import { MeetingsView } from '@/components/meetings/meetings-view';
import { getServerAuthContext } from '@/lib/auth/session';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import { MeetingService } from '@/services/meetings/meeting.service';
import { ProjectService } from '@/services/projects/project.service';

export const metadata: Metadata = {
  title: 'Meetings',
};

export const dynamic = 'force-dynamic';

export default async function MeetingsPage() {
  const auth = await getServerAuthContext();
  if (!auth.user || !auth.activeOrganization) {
    return null;
  }

  const projectService = new ProjectService(new SupabaseProjectRepository());
  const meetingService = new MeetingService(new SupabaseMeetingRepository());

  const [projectsOutcome, meetingsOutcome] = await Promise.all([
    projectService
      .listProjects(auth.activeOrganization.organizationId, {
        page: 1,
        pageSize: 50,
        sortBy: 'updated_at',
        status: 'all',
      })
      .then((data) => ({ data, error: null as string | null }))
      .catch((err) => ({
        data: { items: [], total: 0, page: 1, pageSize: 50, totalPages: 1 },
        error: err instanceof Error ? err.message : 'Unable to load projects.',
      })),
    meetingService
      .listOrganizationMeetings(
        {
          userId: auth.user.id,
          organizationId: auth.activeOrganization.organizationId,
          organizationRole: auth.activeOrganization.role,
        },
        { page: 1, pageSize: 30, sort: 'newest', processingStatus: 'all' },
      )
      .then((data) => ({ data, error: null as string | null }))
      .catch((err) => ({
        data: { items: [], total: 0, page: 1, pageSize: 30, totalPages: 1 },
        error: err instanceof Error ? err.message : 'Unable to load meetings.',
      })),
  ]);

  const loadError = projectsOutcome.error ?? meetingsOutcome.error;
  const canWrite = auth.activeOrganization.role !== 'viewer';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meetings & Transcripts"
        description="Manage project meetings, ingest transcripts (.txt, .vtt, .srt, .pdf, .docx), and inspect normalized records."
        status="implemented"
        statusLabel="Live Workspace · Step 5"
      />
      <MeetingsView
        initialMeetings={meetingsOutcome.data.items}
        projects={projectsOutcome.data.items}
        canWrite={canWrite}
        loadError={loadError}
      />
    </div>
  );
}
