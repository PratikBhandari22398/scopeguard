import type { MeetingRepository } from '@/repositories/meetings/meeting.repository';
import { createMeetingSchema } from '@/lib/validations/meeting';
import { sanitizePlainText } from '@/lib/security/sanitize';
import type { CreateMeetingInput, Meeting } from '@/types';

export class MeetingService {
  constructor(private readonly meetingRepository: MeetingRepository) {}

  async listMeetings(projectId: string): Promise<Meeting[]> {
    return this.meetingRepository.listByProject(projectId);
  }

  async createMeeting(input: CreateMeetingInput): Promise<Meeting> {
    const validated = createMeetingSchema.parse(input);
    return this.meetingRepository.create({
      ...validated,
      transcriptText: validated.transcriptText
        ? sanitizePlainText(validated.transcriptText, 250_000)
        : undefined,
    });
  }
}
