import { describe, expect, it } from 'vitest';
import { sanitizePlainText, validateMeetingUploadFile } from '@/lib/security';

describe('Upload & Sanitization Security Helpers', () => {
  it('accepts valid transcript files within size limits', () => {
    const res = validateMeetingUploadFile({
      name: 'kickoff-transcript.vtt',
      size: 2048,
      type: 'text/vtt',
    });
    expect(res.valid).toBe(true);
    expect(res.kind).toBe('transcript');
  });

  it('rejects unsupported executable extensions', () => {
    const res = validateMeetingUploadFile({
      name: 'payload.exe',
      size: 1024,
      type: 'application/octet-stream',
    });
    expect(res.valid).toBe(false);
    expect(res.kind).toBe('unknown');
  });

  it('rejects oversized transcript files', () => {
    const res = validateMeetingUploadFile({
      name: 'huge.txt',
      size: 10 * 1024 * 1024,
      type: 'text/plain',
    });
    expect(res.valid).toBe(false);
  });

  it('strips control characters while preserving standard newlines', () => {
    const cleaned = sanitizePlainText('Hello\u0000\u0007\nWorld');
    expect(cleaned).toBe('Hello\nWorld');
  });
});
