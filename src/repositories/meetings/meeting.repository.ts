import type { CreateMeetingInput, Meeting } from '@/types';

export interface MeetingRepository {
  listByProject(projectId: string): Promise<Meeting[]>;
  findById(meetingId: string): Promise<Meeting | null>;
  create(input: CreateMeetingInput): Promise<Meeting>;
}

export class SupabaseMeetingRepository implements MeetingRepository {
  async listByProject(_projectId: string): Promise<Meeting[]> {
    throw new Error(
      'SupabaseMeetingRepository.listByProject is planned for Phase 3 and not yet connected.',
    );
  }

  async findById(_meetingId: string): Promise<Meeting | null> {
    throw new Error(
      'SupabaseMeetingRepository.findById is planned for Phase 3 and not yet connected.',
    );
  }

  async create(_input: CreateMeetingInput): Promise<Meeting> {
    throw new Error(
      'SupabaseMeetingRepository.create is planned for Phase 3 and not yet connected.',
    );
  }
}
