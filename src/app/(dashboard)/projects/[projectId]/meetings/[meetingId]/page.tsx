import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MeetingDetailView } from '@/components/meetings/meeting-detail-view';
import { getServerAuthContext } from '@/lib/auth/session';
import { projectIdParamSchema } from '@/lib/validations/project';
import { meetingIdParamSchema } from '@/lib/validations/meeting';
import { SupabaseMeetingRepository } from '@/repositories/meetings/meeting.repository';
import { SupabaseProjectRepository } from '@/repositories/projects/project.repository';
import { MeetingService } from '@/services/meetings/meeting.service';
import { ProjectService } from '@/services/projects/project.service';

export const metadata: Metadata = {
  title: 'Meeting Transcript',
};

export const dynamic = 'force-dynamic';

export default async function ProjectMeetingDetailPage({
  params,
}: {
  params: Promise<{ projectId: string; meetingId: string }>;
}) {
  const { projectId, meetingId } = await params;

  const parsedProject = projectIdParamSchema.safeParse({ projectId });
  const parsedMeeting = meetingIdParamSchema.safeParse({ meetingId });
  if (!parsedProject.success || !parsedMeeting.success) {
    notFound();
  }

  const auth = await getServerAuthContext();
  if (!auth.user || !auth.activeOrganization) {
    notFound();
  }

  const projectService = new ProjectService(new SupabaseProjectRepository());
  const project = await projectService.getProject(
    auth.activeOrganization.organizationId,
    parsedProject.data.projectId,
  );
  if (!project) {
    notFound();
  }

  const meetingRepo = new SupabaseMeetingRepository();
  const meetingService = new MeetingService(meetingRepo);
  const meeting = await meetingService
    .getMeeting(
      {
        userId: auth.user.id,
        organizationId: auth.activeOrganization.organizationId,
        organizationRole: auth.activeOrganization.role,
      },
      parsedMeeting.data.meetingId,
    )
    .catch(() => null);

  if (!meeting || meeting.projectId !== project.id) {
    notFound();
  }

  const currentMember = project.members.find((m) => m.userId === auth.user!.id);
  const orgRole = auth.activeOrganization.role;
  const canDelete =
    orgRole === 'owner' ||
    orgRole === 'admin' ||
    project.ownerUserId === auth.user.id ||
    project.createdBy === auth.user.id ||
    currentMember?.role === 'lead';

  const canWrite =
    canDelete ||
    (orgRole === 'member' && (!currentMember || currentMember.role === 'editor'));

  return (
    <MeetingDetailView
      initialMeeting={meeting}
      projectName={project.name}
      canWrite={canWrite}
      canDelete={canDelete}
    />
  );
}
