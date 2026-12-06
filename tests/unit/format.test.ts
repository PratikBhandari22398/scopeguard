import { describe, expect, it } from 'vitest';
import {
  formatConfidencePercent,
  formatDateShort,
  formatFileSize,
} from '@/lib/utils/format';

describe('Formatting utilities', () => {
  it('formats confidence scores and manual null state', () => {
    expect(formatConfidencePercent(0.875)).toBe('88% AI confidence');
    expect(formatConfidencePercent(null)).toBe('Manual');
  });

  it('formats file sizes cleanly', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
  });

  it('handles missing dates safely', () => {
    expect(formatDateShort(null)).toBe('Not scheduled');
  });
});
