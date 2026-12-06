import { APP_CONFIG } from '@/config/app.config';

export type UploadFileKind = 'transcript' | 'document' | 'audio' | 'unknown';

export interface UploadValidationResult {
  valid: boolean;
  kind: UploadFileKind;
  extension?: string;
  canonicalMimeType?: string;
  error?: string;
}

const TRANSCRIPT_MIME_TYPES = new Set([
  'text/plain',
  'text/markdown',
  'text/vtt',
  'application/x-subrip',
  'text/srt',
  'application/srt',
  'application/json',
  '',
]);

const DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'application/x-pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '',
]);

const AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/webm',
  '',
]);

const EXTENSION_MIME_MAP: Record<string, string> = {
  '.txt': 'text/plain',
  '.md': 'text/markdown',
  '.vtt': 'text/vtt',
  '.srt': 'application/x-subrip',
  '.json': 'application/json',
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.webm': 'audio/webm',
};

export function extractFileExtension(filename: string): string {
  const baseName = filename.trim().split(/[\\/]/).pop() ?? '';
  const extIndex = baseName.lastIndexOf('.');
  return extIndex > 0 ? baseName.slice(extIndex).toLowerCase() : '';
}

export function sanitizeStorageFilename(filename: string): string {
  const baseName = filename.trim().split(/[\\/]/).pop() ?? 'upload';
  const cleaned = baseName
    .replace(/\.\.+/g, '.')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  return cleaned.length > 0 ? cleaned.slice(0, 140) : 'meeting-source';
}

export function validateMeetingUploadFile(file: {
  name: string;
  size: number;
  type?: string;
}): UploadValidationResult {
  const extension = extractFileExtension(file.name);
  const mimeType = (file.type ?? '').trim().toLowerCase();

  if (!file.name.trim()) {
    return { valid: false, kind: 'unknown', error: 'Filename is required.' };
  }

  if (file.size <= 0) {
    return { valid: false, kind: 'unknown', error: 'Uploaded file cannot be empty.' };
  }

  const isTranscriptExt = (
    APP_CONFIG.uploadLimits.allowedTranscriptExtensions as readonly string[]
  ).includes(extension);

  if (isTranscriptExt) {
    if (file.size > APP_CONFIG.uploadLimits.maxTranscriptBytes) {
      return {
        valid: false,
        kind: 'transcript',
        extension,
        error: 'Transcript file exceeds the 5 MB upload limit.',
      };
    }
    if (!TRANSCRIPT_MIME_TYPES.has(mimeType)) {
      return {
        valid: false,
        kind: 'transcript',
        extension,
        error: 'Transcript MIME type is not supported.',
      };
    }
    return {
      valid: true,
      kind: 'transcript',
      extension,
      canonicalMimeType: EXTENSION_MIME_MAP[extension] ?? 'text/plain',
    };
  }

  const isDocumentExt = (
    APP_CONFIG.uploadLimits.allowedDocumentExtensions as readonly string[]
  ).includes(extension);

  if (isDocumentExt) {
    if (file.size > APP_CONFIG.uploadLimits.maxDocumentBytes) {
      return {
        valid: false,
        kind: 'document',
        extension,
        error: 'Document file exceeds the 10 MB upload limit.',
      };
    }
    if (!DOCUMENT_MIME_TYPES.has(mimeType)) {
      return {
        valid: false,
        kind: 'document',
        extension,
        error: 'Document MIME type does not match the file extension.',
      };
    }
    if (extension === '.pdf' && mimeType && !mimeType.includes('pdf')) {
      return {
        valid: false,
        kind: 'document',
        extension,
        error: 'Invalid MIME type for PDF file.',
      };
    }
    if (
      extension === '.docx' &&
      mimeType &&
      mimeType !==
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      return {
        valid: false,
        kind: 'document',
        extension,
        error: 'Invalid MIME type for DOCX file.',
      };
    }
    return {
      valid: true,
      kind: 'document',
      extension,
      canonicalMimeType: EXTENSION_MIME_MAP[extension],
    };
  }

  const isAudioExt = (
    APP_CONFIG.uploadLimits.allowedAudioExtensions as readonly string[]
  ).includes(extension);

  if (isAudioExt) {
    if (file.size > APP_CONFIG.uploadLimits.maxAudioBytes) {
      return {
        valid: false,
        kind: 'audio',
        extension,
        error: 'Audio file exceeds the 50 MB upload limit.',
      };
    }
    if (!AUDIO_MIME_TYPES.has(mimeType)) {
      return {
        valid: false,
        kind: 'audio',
        extension,
        error: 'Audio MIME type is not supported.',
      };
    }
    return {
      valid: true,
      kind: 'audio',
      extension,
      canonicalMimeType: EXTENSION_MIME_MAP[extension] ?? 'audio/mpeg',
    };
  }

  return {
    valid: false,
    kind: 'unknown',
    extension,
    error: `Unsupported file extension "${extension || 'none'}". Allowed: .txt, .vtt, .srt, .pdf, .docx, .md, .json (plus audio formats .mp3, .wav, .m4a, .webm).`,
  };
}

export function validateFileBufferSignature(
  extension: string,
  buffer: Uint8Array,
): { valid: boolean; error?: string } {
  if (buffer.byteLength === 0) {
    return { valid: false, error: 'Uploaded file is empty.' };
  }

  if (extension === '.pdf') {
    const header = Buffer.from(buffer.slice(0, 5)).toString('ascii');
    if (header !== '%PDF-') {
      return {
        valid: false,
        error: 'Uploaded file does not have a valid PDF signature (%PDF-).',
      };
    }
    return { valid: true };
  }

  if (extension === '.docx') {
    // DOCX files are OpenXML ZIP archives starting with PK\x03\x04 (or empty zip PK\x05\x06)
    if (buffer.byteLength < 4 || buffer[0] !== 0x50 || buffer[1] !== 0x4b) {
      return {
        valid: false,
        error: 'Uploaded file does not have a valid DOCX (OpenXML ZIP) signature.',
      };
    }
    return { valid: true };
  }

  if (
    extension === '.txt' ||
    extension === '.vtt' ||
    extension === '.srt' ||
    extension === '.md' ||
    extension === '.json'
  ) {
    // Reject binary payloads masquerading as plain text transcripts
    const sample = buffer.slice(0, Math.min(buffer.byteLength, 4096));
    for (let i = 0; i < sample.length; i += 1) {
      if (sample[i] === 0x00) {
        return {
          valid: false,
          error: 'Binary bytes detected in text transcript upload.',
        };
      }
    }
    return { valid: true };
  }

  return { valid: true };
}
