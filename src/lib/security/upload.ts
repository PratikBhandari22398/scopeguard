import { APP_CONFIG } from '@/config/app.config';

export interface UploadValidationResult {
  valid: boolean;
  kind: 'transcript' | 'audio' | 'unknown';
  error?: string;
}

const TRANSCRIPT_MIME_TYPES = new Set([
  'text/plain',
  'text/markdown',
  'text/vtt',
  'application/x-subrip',
  'application/json',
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
]);

export function validateMeetingUploadFile(file: {
  name: string;
  size: number;
  type?: string;
}): UploadValidationResult {
  const normalizedName = file.name.trim().toLowerCase();
  const extIndex = normalizedName.lastIndexOf('.');
  const extension = extIndex >= 0 ? normalizedName.slice(extIndex) : '';
  const mimeType = (file.type ?? '').toLowerCase();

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
        error: 'Transcript file exceeds the 5 MB upload limit.',
      };
    }
    if (!TRANSCRIPT_MIME_TYPES.has(mimeType)) {
      return {
        valid: false,
        kind: 'transcript',
        error: 'Transcript MIME type is not supported.',
      };
    }
    return { valid: true, kind: 'transcript' };
  }

  const isAudioExt = (
    APP_CONFIG.uploadLimits.allowedAudioExtensions as readonly string[]
  ).includes(extension);

  if (isAudioExt) {
    if (file.size > APP_CONFIG.uploadLimits.maxAudioBytes) {
      return {
        valid: false,
        kind: 'audio',
        error: 'Audio file exceeds the 50 MB upload limit.',
      };
    }
    if (mimeType && !AUDIO_MIME_TYPES.has(mimeType)) {
      return {
        valid: false,
        kind: 'audio',
        error: 'Audio MIME type is not supported.',
      };
    }
    return { valid: true, kind: 'audio' };
  }

  return {
    valid: false,
    kind: 'unknown',
    error: `Unsupported file extension "${extension || 'none'}". Allowed: .txt, .md, .vtt, .srt, .json, .mp3, .wav, .m4a, .webm.`,
  };
}
