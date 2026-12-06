import type { MeetingStatus, ProjectSourceType } from './database';

export interface Meeting {
  id: string;
  projectId: string;
  sourceId: string | null;
  sourceType: ProjectSourceType;
  title: string;
  heldAt: string | null;
  status: MeetingStatus;
  transcriptStoragePath: string | null;
  transcriptPreview: string | null;
  summary: string | null;
  participants: string[];
  createdAt: string;
  updatedAt: string;
  isDemoData?: boolean;
}

export interface CreateMeetingInput {
  projectId: string;
  title: string;
  heldAt?: string;
  sourceType?: ProjectSourceType;
  participants?: string[];
  transcriptText?: string;
}
