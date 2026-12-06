import { APP_CONFIG } from '@/config/app.config';
import { sanitizeStorageFilename } from '@/lib/security/upload';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface StorageUploadRequest {
  organizationId: string;
  projectId: string;
  meetingId: string;
  filename: string;
  contentType: string;
  buffer: Uint8Array;
}

export interface StorageUploadResult {
  bucket: string;
  path: string;
}

export class FileStorageError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = 'FileStorageError';
    this.statusCode = statusCode;
  }
}

export interface MeetingFileStorage {
  buildScopedPath(input: {
    organizationId: string;
    projectId: string;
    meetingId: string;
    filename: string;
  }): string;
  uploadSource(input: StorageUploadRequest): Promise<StorageUploadResult>;
  downloadSource(storagePath: string): Promise<Uint8Array>;
  createSignedDownloadUrl(
    storagePath: string,
    expiresInSeconds?: number,
  ): Promise<string>;
  deleteSource(storagePath: string): Promise<void>;
}

export class FileStorageService implements MeetingFileStorage {
  readonly bucketName = APP_CONFIG.uploadLimits.storageBucket;

  buildScopedPath(input: {
    organizationId: string;
    projectId: string;
    meetingId: string;
    filename: string;
  }): string {
    if (
      !UUID_RE.test(input.organizationId) ||
      !UUID_RE.test(input.projectId) ||
      !UUID_RE.test(input.meetingId)
    ) {
      throw new FileStorageError(
        'Invalid organization, project, or meeting identifier for storage path.',
        400,
      );
    }

    const safeFilename = sanitizeStorageFilename(input.filename);
    const stamp = Date.now();
    const randomSuffix = crypto.randomUUID().slice(0, 8);
    const scopedPath = `${input.organizationId}/${input.projectId}/${input.meetingId}/${stamp}-${randomSuffix}-${safeFilename}`;

    if (scopedPath.includes('..') || scopedPath.startsWith('/')) {
      throw new FileStorageError('Unsafe storage path detected.', 400);
    }

    return scopedPath;
  }

  assertPathMatchesScope(
    storagePath: string,
    organizationId: string,
    projectId?: string,
  ): void {
    const normalized = storagePath.trim();
    if (!normalized || normalized.includes('..') || normalized.startsWith('/')) {
      throw new FileStorageError('Invalid storage path.', 400);
    }

    const expectedPrefix = projectId
      ? `${organizationId}/${projectId}/`
      : `${organizationId}/`;
    if (!normalized.startsWith(expectedPrefix)) {
      throw new FileStorageError(
        'Storage path does not match authorized tenant scope.',
        403,
      );
    }
  }

  async uploadSource(input: StorageUploadRequest): Promise<StorageUploadResult> {
    const storagePath = this.buildScopedPath({
      organizationId: input.organizationId,
      projectId: input.projectId,
      meetingId: input.meetingId,
      filename: input.filename,
    });

    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.storage
      .from(this.bucketName)
      .upload(storagePath, Buffer.from(input.buffer), {
        contentType: input.contentType,
        upsert: false,
      });

    if (error) {
      throw new FileStorageError(`Private storage upload failed: ${error.message}`, 500);
    }

    return {
      bucket: this.bucketName,
      path: storagePath,
    };
  }

  async downloadSource(storagePath: string): Promise<Uint8Array> {
    if (!storagePath || storagePath.includes('..')) {
      throw new FileStorageError('Invalid storage path.', 400);
    }

    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.storage
      .from(this.bucketName)
      .download(storagePath);

    if (error || !data) {
      throw new FileStorageError(
        error?.message ?? 'Unable to download source file from private storage.',
        500,
      );
    }

    return new Uint8Array(await data.arrayBuffer());
  }

  async createSignedDownloadUrl(
    storagePath: string,
    expiresInSeconds = 120,
  ): Promise<string> {
    if (!storagePath || storagePath.includes('..')) {
      throw new FileStorageError('Invalid storage path.', 400);
    }

    const boundedExpiry = Math.min(300, Math.max(30, expiresInSeconds));
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.storage
      .from(this.bucketName)
      .createSignedUrl(storagePath, boundedExpiry, { download: true });

    if (error || !data?.signedUrl) {
      throw new FileStorageError(
        error?.message ?? 'Unable to issue signed download URL.',
        500,
      );
    }

    return data.signedUrl;
  }

  async deleteSource(storagePath: string): Promise<void> {
    if (!storagePath || storagePath.includes('..')) return;
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.storage.from(this.bucketName).remove([storagePath]);

    if (error) {
      throw new FileStorageError(
        `Unable to remove source object from storage: ${error.message}`,
        500,
      );
    }
  }
}
