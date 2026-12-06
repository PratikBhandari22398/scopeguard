import type { MeetingStatus, ProjectSourceType } from './database';

export interface TranscriptSegment {
  id: string;
  index: number;
  speaker: string | null;
  timestampStart: string | null;
  timestampEnd: string | null;
  text: string;
}

export interface TranscriptMetadata {
  format?: 'txt' | 'vtt' | 'srt' | 'pdf' | 'docx' | 'md' | 'json' | 'pasted';
  wordCount: number;
  lineCount: number;
  segmentCount: number;
  speakers: string[];
  hasTimestamps: boolean;
  hasSpeakers: boolean;
  originalFilename?: string | null;
  mimeType?: string | null;
  fileSizeBytes?: number | null;
  extractedBy?: string;
}

export interface MeetingSource {
  id: string;
  projectId: string;
  organizationId: string;
  meetingId: string | null;
  sourceType: ProjectSourceType;
  label: string;
  storageBucket: string;
  storagePath: string | null;
  originalFilename: string | null;
  mimeType: string | null;
  fileSizeBytes: number | null;
  processingStatus: MeetingStatus;
  processingError: string | null;
  extractedText: string | null;
  metadata: Record<string, unknown>;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Meeting {
  id: string;
  projectId: string;
  organizationId?: string;
  sourceId: string | null;
  sourceType: ProjectSourceType;
  title: string;
  heldAt: string | null;
  meetingDate?: string | null;
  duration?: number | null;
  platform?: string;
  description?: string | null;
  status: MeetingStatus;
  processingStatus?: MeetingStatus;
  processingError?: string | null;
  transcriptStoragePath: string | null;
  originalFilePath?: string | null;
  transcriptPreview: string | null;
  transcriptText?: string | null;
  parsedSegments?: TranscriptSegment[];
  transcriptMetadata?: TranscriptMetadata | null;
  summary: string | null;
  participants: string[];
  createdBy?: string | null;
  createdByName?: string | null;
  createdByEmail?: string | null;
  createdAt: string;
  updatedAt: string;
  sources?: MeetingSource[];
  isDemoData?: boolean;
}

export interface MeetingListQuery {
  search?: string;
  processingStatus?: MeetingStatus | 'all';
  dateFrom?: string;
  dateTo?: string;
  sort?: 'newest' | 'oldest';
  page?: number;
  pageSize?: number;
}

export interface PaginatedMeetingsResult {
  items: Meeting[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CreateMeetingInput {
  projectId: string;
  title: string;
  heldAt?: string | null;
  meetingDate?: string | null;
  duration?: number | null;
  platform?: string;
  description?: string | null;
  sourceType?: ProjectSourceType;
  participants?: string[];
  transcriptText?: string;
}

export interface UpdateMeetingInput {
  title?: string;
  meetingDate?: string | null;
  duration?: number | null;
  platform?: string;
  description?: string | null;
  participants?: string[];
  sourceType?: ProjectSourceType;
}
