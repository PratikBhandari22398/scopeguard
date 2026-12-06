import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  CreateMeetingInput,
  Meeting,
  MeetingListQuery,
  MeetingSource,
  PaginatedMeetingsResult,
  TranscriptMetadata,
  TranscriptSegment,
  UpdateMeetingInput,
} from '@/types';
import type {
  DbRow,
  DbUpdate,
  Json,
  MeetingStatus,
  ProjectMemberRole,
  ProjectSourceType,
} from '@/types/database';

export interface ProjectAccessRecord {
  exists: boolean;
  projectOwnerId: string | null;
  projectCreatedBy: string | null;
  projectMemberRole: ProjectMemberRole | null;
}

export interface UpdateMeetingRecordInput extends UpdateMeetingInput {
  sourceId?: string | null;
  processingStatus?: MeetingStatus;
  processingError?: string | null;
  transcriptStoragePath?: string | null;
  originalFilePath?: string | null;
  transcriptText?: string | null;
  parsedSegments?: TranscriptSegment[];
  transcriptMetadata?: TranscriptMetadata | null;
  summary?: string | null;
}

export interface CreateMeetingSourceInput {
  projectId: string;
  organizationId: string;
  meetingId: string;
  sourceType: ProjectSourceType;
  label: string;
  storageBucket: string;
  storagePath: string | null;
  originalFilename: string | null;
  mimeType: string | null;
  fileSizeBytes: number | null;
  processingStatus: MeetingStatus;
  processingError?: string | null;
  extractedText?: string | null;
  metadata?: Record<string, unknown>;
  createdBy: string;
}

export interface UpdateMeetingSourceInput {
  processingStatus?: MeetingStatus;
  processingError?: string | null;
  extractedText?: string | null;
  metadata?: Record<string, unknown>;
}

export interface MeetingRepository {
  getProjectAccess(
    organizationId: string,
    projectId: string,
    userId: string,
  ): Promise<ProjectAccessRecord>;
  listByOrganization(
    organizationId: string,
    query?: MeetingListQuery & { projectId?: string },
  ): Promise<PaginatedMeetingsResult>;
  listByProject(
    organizationId: string,
    projectId: string,
    query?: MeetingListQuery,
  ): Promise<PaginatedMeetingsResult>;
  findById(organizationId: string, meetingId: string): Promise<Meeting | null>;
  create(
    organizationId: string,
    projectId: string,
    actorUserId: string,
    input: Omit<CreateMeetingInput, 'projectId' | 'transcriptText'> & {
      processingStatus?: MeetingStatus;
      sourceId?: string | null;
      summary?: string | null;
    },
  ): Promise<Meeting>;
  update(
    organizationId: string,
    meetingId: string,
    input: UpdateMeetingRecordInput,
  ): Promise<Meeting>;
  deleteMeeting(
    organizationId: string,
    meetingId: string,
  ): Promise<{ deletedStoragePaths: string[] }>;
  listSourcesByMeeting(
    organizationId: string,
    meetingId: string,
  ): Promise<MeetingSource[]>;
  findSourceById(
    organizationId: string,
    meetingId: string,
    sourceId: string,
  ): Promise<MeetingSource | null>;
  createSource(input: CreateMeetingSourceInput): Promise<MeetingSource>;
  updateSource(
    organizationId: string,
    sourceId: string,
    input: UpdateMeetingSourceInput,
  ): Promise<MeetingSource>;
}

function sanitizePostgrestSearch(term: string): string {
  return term.replace(/[,()%_*\\]/g, ' ').trim();
}

function parseSegmentsJson(value: Json | null | undefined): TranscriptSegment[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item): TranscriptSegment | null => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
      const obj = item as Record<string, unknown>;
      if (typeof obj.text !== 'string') return null;
      return {
        id: typeof obj.id === 'string' ? obj.id : `seg-${Math.random()}`,
        index: typeof obj.index === 'number' ? obj.index : 0,
        speaker: typeof obj.speaker === 'string' ? obj.speaker : null,
        timestampStart:
          typeof obj.timestampStart === 'string' ? obj.timestampStart : null,
        timestampEnd: typeof obj.timestampEnd === 'string' ? obj.timestampEnd : null,
        text: obj.text,
      };
    })
    .filter((item): item is TranscriptSegment => item !== null);
}

function parseMetadataJson(value: Json | null | undefined): TranscriptMetadata | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const obj = value as Record<string, unknown>;
  if (Object.keys(obj).length === 0) return null;
  return {
    format:
      typeof obj.format === 'string'
        ? (obj.format as TranscriptMetadata['format'])
        : undefined,
    wordCount: typeof obj.wordCount === 'number' ? obj.wordCount : 0,
    lineCount: typeof obj.lineCount === 'number' ? obj.lineCount : 0,
    segmentCount: typeof obj.segmentCount === 'number' ? obj.segmentCount : 0,
    speakers: Array.isArray(obj.speakers)
      ? obj.speakers.filter((s): s is string => typeof s === 'string')
      : [],
    hasTimestamps: Boolean(obj.hasTimestamps),
    hasSpeakers: Boolean(obj.hasSpeakers),
    originalFilename:
      typeof obj.originalFilename === 'string' ? obj.originalFilename : null,
    mimeType: typeof obj.mimeType === 'string' ? obj.mimeType : null,
    fileSizeBytes: typeof obj.fileSizeBytes === 'number' ? obj.fileSizeBytes : null,
    extractedBy: typeof obj.extractedBy === 'string' ? obj.extractedBy : undefined,
  };
}

function mapSourceRow(row: DbRow<'project_sources'>): MeetingSource {
  const metaObj =
    row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata)
      ? (row.metadata as Record<string, unknown>)
      : {};

  return {
    id: row.id,
    projectId: row.project_id,
    organizationId: row.organization_id,
    meetingId: row.meeting_id,
    sourceType: row.source_type,
    label: row.label,
    storageBucket: row.storage_bucket,
    storagePath: row.storage_path,
    originalFilename: row.original_filename,
    mimeType: row.mime_type,
    fileSizeBytes: row.file_size_bytes,
    processingStatus: row.processing_status,
    processingError: row.processing_error,
    extractedText: row.extracted_text,
    metadata: metaObj,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapMeetingRow(
  row: DbRow<'meetings'>,
  creatorMap: Map<string, { full_name: string | null; email: string }>,
  sources: MeetingSource[] = [],
): Meeting {
  const creator = row.created_by ? creatorMap.get(row.created_by) : undefined;
  const effectiveDate = row.meeting_date ?? row.held_at;
  const effectiveStatus = row.processing_status ?? row.status;
  const effectiveFilePath = row.original_file_path ?? row.transcript_storage_path;
  const preview = row.transcript_text ? row.transcript_text.slice(0, 260) : null;

  return {
    id: row.id,
    projectId: row.project_id,
    organizationId: row.organization_id,
    sourceId: row.source_id,
    sourceType: row.source_type,
    title: row.title,
    heldAt: effectiveDate,
    meetingDate: effectiveDate,
    duration: row.duration,
    platform: row.platform,
    description: row.description,
    status: effectiveStatus,
    processingStatus: effectiveStatus,
    processingError: row.processing_error,
    transcriptStoragePath: effectiveFilePath,
    originalFilePath: effectiveFilePath,
    transcriptPreview: preview,
    transcriptText: row.transcript_text,
    parsedSegments: parseSegmentsJson(row.parsed_segments),
    transcriptMetadata: parseMetadataJson(row.transcript_metadata),
    summary: row.summary,
    participants: row.participants ?? [],
    createdBy: row.created_by,
    createdByName: creator?.full_name ?? null,
    createdByEmail: creator?.email ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    sources,
  };
}

export class SupabaseMeetingRepository implements MeetingRepository {
  private async fetchCreatorMap(
    rows: DbRow<'meetings'>[],
  ): Promise<Map<string, { full_name: string | null; email: string }>> {
    const creatorIds = Array.from(
      new Set(rows.map((r) => r.created_by).filter((id): id is string => Boolean(id))),
    );
    const map = new Map<string, { full_name: string | null; email: string }>();
    if (creatorIds.length === 0) return map;

    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, email')
      .in('id', creatorIds);

    for (const p of data ?? []) {
      map.set(p.id, { full_name: p.full_name, email: p.email });
    }
    return map;
  }

  async getProjectAccess(
    organizationId: string,
    projectId: string,
    userId: string,
  ): Promise<ProjectAccessRecord> {
    const supabase = await createSupabaseServerClient();
    const { data: project, error: projectError } = await supabase
      .from('projects')
      .select('id, owner_user_id, created_by')
      .eq('organization_id', organizationId)
      .eq('id', projectId)
      .is('deleted_at', null)
      .maybeSingle();

    if (projectError) throw new Error(projectError.message);
    if (!project) {
      return {
        exists: false,
        projectOwnerId: null,
        projectCreatedBy: null,
        projectMemberRole: null,
      };
    }

    const { data: member, error: memberError } = await supabase
      .from('project_members')
      .select('role')
      .eq('project_id', projectId)
      .eq('user_id', userId)
      .maybeSingle();

    if (memberError) throw new Error(memberError.message);

    return {
      exists: true,
      projectOwnerId: project.owner_user_id,
      projectCreatedBy: project.created_by,
      projectMemberRole: member?.role ?? null,
    };
  }

  async listByOrganization(
    organizationId: string,
    query: MeetingListQuery & { projectId?: string } = {},
  ): Promise<PaginatedMeetingsResult> {
    const supabase = await createSupabaseServerClient();
    const page = Math.max(1, query.page ?? 1);
    const pageSize = Math.min(50, Math.max(1, query.pageSize ?? 10));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let builder = supabase
      .from('meetings')
      .select('*', { count: 'exact' })
      .eq('organization_id', organizationId)
      .is('deleted_at', null);

    if (query.projectId) {
      builder = builder.eq('project_id', query.projectId);
    }

    if (query.processingStatus && query.processingStatus !== 'all') {
      builder = builder.eq('processing_status', query.processingStatus);
    }

    if (query.dateFrom) {
      builder = builder.gte('meeting_date', `${query.dateFrom}T00:00:00.000Z`);
    }

    if (query.dateTo) {
      builder = builder.lte('meeting_date', `${query.dateTo}T23:59:59.999Z`);
    }

    const searchClean = query.search ? sanitizePostgrestSearch(query.search) : '';
    if (searchClean) {
      builder = builder.or(
        `title.ilike.%${searchClean}%,description.ilike.%${searchClean}%,platform.ilike.%${searchClean}%`,
      );
    }

    const ascending = query.sort === 'oldest';
    builder = builder
      .order('meeting_date', { ascending, nullsFirst: false })
      .order('created_at', { ascending });

    const { data, count, error } = await builder.range(from, to);
    if (error) throw new Error(error.message);

    const rows = data ?? [];
    const creatorMap = await this.fetchCreatorMap(rows);
    const total = count ?? rows.length;

    return {
      items: rows.map((row) => mapMeetingRow(row, creatorMap)),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async listByProject(
    organizationId: string,
    projectId: string,
    query: MeetingListQuery = {},
  ): Promise<PaginatedMeetingsResult> {
    return this.listByOrganization(organizationId, { ...query, projectId });
  }

  async findById(organizationId: string, meetingId: string): Promise<Meeting | null> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('meetings')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('id', meetingId)
      .is('deleted_at', null)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) return null;

    const [creatorMap, sources] = await Promise.all([
      this.fetchCreatorMap([data]),
      this.listSourcesByMeeting(organizationId, meetingId),
    ]);

    return mapMeetingRow(data, creatorMap, sources);
  }

  async create(
    organizationId: string,
    projectId: string,
    actorUserId: string,
    input: Omit<CreateMeetingInput, 'projectId' | 'transcriptText'> & {
      processingStatus?: MeetingStatus;
      sourceId?: string | null;
      summary?: string | null;
    },
  ): Promise<Meeting> {
    const supabase = await createSupabaseServerClient();
    const meetingDate = input.meetingDate ?? input.heldAt ?? new Date().toISOString();
    const initialStatus = input.processingStatus ?? 'pending';

    const { data, error } = await supabase
      .from('meetings')
      .insert({
        organization_id: organizationId,
        project_id: projectId,
        source_id: input.sourceId ?? null,
        title: input.title,
        held_at: meetingDate,
        meeting_date: meetingDate,
        duration: input.duration ?? null,
        platform: input.platform ?? 'manual',
        description: input.description ?? null,
        source_type: input.sourceType ?? 'manual_transcript',
        status: initialStatus,
        processing_status: initialStatus,
        participants: input.participants ?? [],
        summary: input.summary ?? null,
        created_by: actorUserId,
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message);

    const creatorMap = await this.fetchCreatorMap([data]);
    return mapMeetingRow(data, creatorMap, []);
  }

  async update(
    organizationId: string,
    meetingId: string,
    input: UpdateMeetingRecordInput,
  ): Promise<Meeting> {
    const supabase = await createSupabaseServerClient();
    const patch: DbUpdate<'meetings'> = {};

    if (input.title !== undefined) patch.title = input.title;
    if (input.meetingDate !== undefined) {
      patch.meeting_date = input.meetingDate;
      patch.held_at = input.meetingDate;
    }
    if (input.duration !== undefined) patch.duration = input.duration;
    if (input.platform !== undefined) patch.platform = input.platform;
    if (input.description !== undefined) patch.description = input.description;
    if (input.participants !== undefined) patch.participants = input.participants;
    if (input.sourceType !== undefined) patch.source_type = input.sourceType;
    if (input.sourceId !== undefined) patch.source_id = input.sourceId;
    if (input.processingStatus !== undefined) {
      patch.processing_status = input.processingStatus;
      patch.status = input.processingStatus;
    }
    if (input.processingError !== undefined) {
      patch.processing_error = input.processingError;
    }
    if (input.transcriptStoragePath !== undefined) {
      patch.transcript_storage_path = input.transcriptStoragePath;
    }
    if (input.originalFilePath !== undefined) {
      patch.original_file_path = input.originalFilePath;
      patch.transcript_storage_path = input.originalFilePath;
    }
    if (input.transcriptText !== undefined) {
      patch.transcript_text = input.transcriptText;
    }
    if (input.parsedSegments !== undefined) {
      patch.parsed_segments = input.parsedSegments as unknown as Json;
    }
    if (input.transcriptMetadata !== undefined) {
      patch.transcript_metadata = (input.transcriptMetadata ?? {}) as unknown as Json;
    }
    if (input.summary !== undefined) patch.summary = input.summary;

    const { data, error } = await supabase
      .from('meetings')
      .update(patch)
      .eq('organization_id', organizationId)
      .eq('id', meetingId)
      .is('deleted_at', null)
      .select('*')
      .single();

    if (error) throw new Error(error.message);

    const [creatorMap, sources] = await Promise.all([
      this.fetchCreatorMap([data]),
      this.listSourcesByMeeting(organizationId, meetingId),
    ]);
    return mapMeetingRow(data, creatorMap, sources);
  }

  async deleteMeeting(
    organizationId: string,
    meetingId: string,
  ): Promise<{ deletedStoragePaths: string[] }> {
    const supabase = await createSupabaseServerClient();
    const sources = await this.listSourcesByMeeting(organizationId, meetingId);
    const paths = sources
      .map((s) => s.storagePath)
      .filter((p): p is string => Boolean(p));

    if (sources.length > 0) {
      const { error: deleteSourcesError } = await supabase
        .from('project_sources')
        .delete()
        .eq('organization_id', organizationId)
        .eq('meeting_id', meetingId);

      if (deleteSourcesError) throw new Error(deleteSourcesError.message);
    }

    const { error } = await supabase
      .from('meetings')
      .delete()
      .eq('organization_id', organizationId)
      .eq('id', meetingId);

    if (error) throw new Error(error.message);

    return { deletedStoragePaths: paths };
  }

  async listSourcesByMeeting(
    organizationId: string,
    meetingId: string,
  ): Promise<MeetingSource[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('project_sources')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('meeting_id', meetingId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []).map(mapSourceRow);
  }

  async findSourceById(
    organizationId: string,
    meetingId: string,
    sourceId: string,
  ): Promise<MeetingSource | null> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('project_sources')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('meeting_id', meetingId)
      .eq('id', sourceId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return data ? mapSourceRow(data) : null;
  }

  async createSource(input: CreateMeetingSourceInput): Promise<MeetingSource> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('project_sources')
      .insert({
        project_id: input.projectId,
        organization_id: input.organizationId,
        meeting_id: input.meetingId,
        source_type: input.sourceType,
        label: input.label,
        storage_bucket: input.storageBucket,
        storage_path: input.storagePath,
        original_filename: input.originalFilename,
        mime_type: input.mimeType,
        file_size_bytes: input.fileSizeBytes,
        processing_status: input.processingStatus,
        processing_error: input.processingError ?? null,
        extracted_text: input.extractedText ?? null,
        metadata: (input.metadata ?? {}) as Json,
        created_by: input.createdBy,
      })
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapSourceRow(data);
  }

  async updateSource(
    organizationId: string,
    sourceId: string,
    input: UpdateMeetingSourceInput,
  ): Promise<MeetingSource> {
    const supabase = await createSupabaseServerClient();
    const patch: DbUpdate<'project_sources'> = {};

    if (input.processingStatus !== undefined) {
      patch.processing_status = input.processingStatus;
    }
    if (input.processingError !== undefined) {
      patch.processing_error = input.processingError;
    }
    if (input.extractedText !== undefined) {
      patch.extracted_text = input.extractedText;
    }
    if (input.metadata !== undefined) {
      patch.metadata = input.metadata as Json;
    }

    const { data, error } = await supabase
      .from('project_sources')
      .update(patch)
      .eq('organization_id', organizationId)
      .eq('id', sourceId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return mapSourceRow(data);
  }
}
