import { describe, expect, it } from 'vitest';
import {
  sanitizeStorageFilename,
  validateFileBufferSignature,
  validateMeetingUploadFile,
} from '@/lib/security/upload';
import {
  FileStorageError,
  FileStorageService,
} from '@/services/meetings/file-storage.service';
import {
  TranscriptExtractionError,
  TranscriptExtractionService,
} from '@/services/meetings/transcript-extraction.service';
import {
  TranscriptParseError,
  TranscriptParser,
} from '@/services/meetings/transcript-parser';

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc ^= bytes[i] ?? 0;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Builds a minimal valid Stored-mode ZIP archive for testing real mammoth .docx extraction.
 */
function buildMinimalDocxBuffer(paragraphs: string[]): Uint8Array {
  const paragraphXml = paragraphs
    .map(
      (p) =>
        `<w:p><w:r><w:t>${p
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')}</w:t></w:r></w:p>`,
    )
    .join('');

  const files: Array<{ name: string; content: Buffer }> = [
    {
      name: '[Content_Types].xml',
      content: Buffer.from(
        '<?xml version="1.0" encoding="UTF-8"?>' +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
          '<Default Extension="xml" ContentType="application/xml"/>' +
          '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
          '</Types>',
        'utf8',
      ),
    },
    {
      name: '_rels/.rels',
      content: Buffer.from(
        '<?xml version="1.0" encoding="UTF-8"?>' +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
          '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
          '</Relationships>',
        'utf8',
      ),
    },
    {
      name: 'word/document.xml',
      content: Buffer.from(
        '<?xml version="1.0" encoding="UTF-8"?>' +
          '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
          `<w:body>${paragraphXml}</w:body>` +
          '</w:document>',
        'utf8',
      ),
    },
  ];

  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf8');
    const dataBuf = file.content;
    const fileCrc = crc32(dataBuf);

    const localHeader = Buffer.alloc(30 + nameBuf.length);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8); // Stored (no compression)
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(fileCrc, 14);
    localHeader.writeUInt32LE(dataBuf.length, 18);
    localHeader.writeUInt32LE(dataBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);
    nameBuf.copy(localHeader, 30);

    localParts.push(localHeader, dataBuf);

    const centralHeader = Buffer.alloc(46 + nameBuf.length);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(fileCrc, 16);
    centralHeader.writeUInt32LE(dataBuf.length, 20);
    centralHeader.writeUInt32LE(dataBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);
    nameBuf.copy(centralHeader, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + dataBuf.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(files.length, 8);
  endRecord.writeUInt16LE(files.length, 10);
  endRecord.writeUInt32LE(centralDir.length, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return new Uint8Array(Buffer.concat([...localParts, centralDir, endRecord]));
}

/**
 * Builds a minimal valid PDF 1.4 binary with selectable text for testing real unpdf extraction.
 */
function buildMinimalPdfBuffer(textLine: string): Uint8Array {
  const escaped = textLine
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
  const stream = `BT\n/F1 12 Tf\n72 720 Td\n(${escaped}) Tj\nET\n`;

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    `5 0 obj\n<< /Length ${Buffer.byteLength(stream, 'ascii')} >>\nstream\n${stream}endstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'ascii'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'ascii');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return new Uint8Array(Buffer.from(pdf, 'ascii'));
}

describe('TranscriptParser & TranscriptExtractionService', () => {
  const parser = new TranscriptParser();
  const extractor = new TranscriptExtractionService(parser);

  it('parses WebVTT files preserving voice speakers, timestamps, and dialogue', async () => {
    const vtt = [
      'WEBVTT',
      '',
      'NOTE Ignore metadata block',
      '',
      '1',
      '00:00:02.000 --> 00:00:06.500 align:start',
      '<v Maya Patel>Client requested audit logs for all role changes.</v>',
      '',
      '2',
      '00:01:10.250 --> 00:01:15.000',
      'Pratik Bhandari: Confirmed, this replaces manual spreadsheet exports.',
    ].join('\n');

    const extracted = await extractor.extract({
      filename: 'kickoff.vtt',
      mimeType: 'text/vtt',
      size: Buffer.byteLength(vtt),
      buffer: Buffer.from(vtt, 'utf8'),
    });

    expect(extracted.kind).toBe('transcript');
    expect(extracted.parsed?.segments).toHaveLength(2);
    expect(extracted.parsed?.segments[0]).toMatchObject({
      speaker: 'Maya Patel',
      timestampStart: '00:00:02.000',
      timestampEnd: '00:00:06.500',
      text: 'Client requested audit logs for all role changes.',
    });
    expect(extracted.parsed?.segments[1]?.speaker).toBe('Pratik Bhandari');
    expect(extracted.parsed?.metadata.speakers).toEqual([
      'Maya Patel',
      'Pratik Bhandari',
    ]);
  });

  it('parses SRT files accurately preserving cue timings and speaker prefixes', async () => {
    const srt = [
      '1',
      '00:00:01,200 --> 00:00:04,800',
      '<i>Client Sponsor: We need weekly status exports every Friday.</i>',
      '',
      '2',
      '00:00:05,000 --> 00:00:09,100',
      'Delivery Lead: Understood, adding PDF and CSV deliverables.',
    ].join('\n');

    const extracted = await extractor.extract({
      filename: 'scope-review.srt',
      mimeType: 'application/x-subrip',
      size: Buffer.byteLength(srt),
      buffer: Buffer.from(srt, 'utf8'),
    });

    expect(extracted.parsed?.segments).toHaveLength(2);
    expect(extracted.parsed?.segments[0]).toMatchObject({
      speaker: 'Client Sponsor',
      timestampStart: '00:00:01.200',
      timestampEnd: '00:00:04.800',
      text: 'We need weekly status exports every Friday.',
    });
    expect(extracted.parsed?.normalizedText).toContain('Delivery Lead:');
  });

  it('preserves unstructured TXT paragraphs and timestamped lines without discarding content', async () => {
    const txt = [
      '[00:02:10] Sarah Chen: SSO stays deferred until Phase 2.',
      '[00:03:05] Alex Rivera: Agreed, launch with email and password auth.',
      '',
      'Follow-up action: finalize staging acceptance checklist before Friday.',
    ].join('\n');

    const parsed = parser.parse(txt, { format: 'txt' });
    expect(parsed.segments).toHaveLength(3);
    expect(parsed.normalizedText).toContain('SSO stays deferred until Phase 2.');
    expect(parsed.normalizedText).toContain(
      'Follow-up action: finalize staging acceptance checklist before Friday.',
    );
  });

  it('extracts readable paragraphs from real DOCX and PDF binaries', async () => {
    const docxBuffer = buildMinimalDocxBuffer([
      'Maya Patel: Approved onboarding deliverable checklist.',
      'Pratik Bhandari: Target rollout date remains March 15.',
    ]);
    const docxOut = await extractor.extract({
      filename: 'client-notes.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      size: docxBuffer.byteLength,
      buffer: docxBuffer,
    });
    expect(docxOut.kind).toBe('document');
    expect(docxOut.parsed?.normalizedText).toContain(
      'Approved onboarding deliverable checklist.',
    );

    const pdfBuffer = buildMinimalPdfBuffer(
      'Client Sponsor confirmed Phase 1 baseline deliverables.',
    );
    const pdfOut = await extractor.extract({
      filename: 'baseline-signoff.pdf',
      mimeType: 'application/pdf',
      size: pdfBuffer.byteLength,
      buffer: pdfBuffer,
    });
    expect(pdfOut.kind).toBe('document');
    expect(pdfOut.parsed?.normalizedText).toContain(
      'Client Sponsor confirmed Phase 1 baseline deliverables.',
    );
  });

  it('rejects unsupported extensions, oversized files, invalid MIME types, and spoofed signatures', async () => {
    expect(
      validateMeetingUploadFile({
        name: 'malware.exe',
        size: 1024,
        type: 'application/octet-stream',
      }).valid,
    ).toBe(false);

    expect(
      validateMeetingUploadFile({
        name: 'oversized.pdf',
        size: 12 * 1024 * 1024,
        type: 'application/pdf',
      }).valid,
    ).toBe(false);

    expect(
      validateMeetingUploadFile({
        name: 'huge-audio.mp3',
        size: 55 * 1024 * 1024,
        type: 'audio/mpeg',
      }).valid,
    ).toBe(false);

    const fakePdf = Buffer.from('NOT-A-PDF-PAYLOAD', 'utf8');
    await expect(
      extractor.extract({
        filename: 'spoofed.pdf',
        mimeType: 'application/pdf',
        size: fakePdf.byteLength,
        buffer: fakePdf,
      }),
    ).rejects.toBeInstanceOf(TranscriptExtractionError);

    expect(
      validateFileBufferSignature('.txt', new Uint8Array([0x41, 0x00, 0x42])).valid,
    ).toBe(false);

    expect(() => parser.parse('WEBVTT\n\nNOTE No cues here', { format: 'vtt' })).toThrow(
      TranscriptParseError,
    );
  });

  it('sanitizes filenames and prevents path traversal in FileStorageService', () => {
    expect(sanitizeStorageFilename('../../etc/passwd')).toBe('passwd');
    expect(sanitizeStorageFilename('Sprint Review (Final).vtt')).toBe(
      'Sprint-Review-Final-.vtt',
    );

    const storage = new FileStorageService();
    const scoped = storage.buildScopedPath({
      organizationId: '11111111-1111-4111-8111-111111111111',
      projectId: '22222222-2222-4222-8222-222222222222',
      meetingId: '33333333-3333-4333-8333-333333333333',
      filename: '../../notes/../../kickoff.vtt',
    });

    expect(
      scoped.startsWith(
        '11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/33333333-3333-4333-8333-333333333333/',
      ),
    ).toBe(true);
    expect(scoped).not.toContain('..');

    expect(() =>
      storage.assertPathMatchesScope(
        'other-org/22222222-2222-4222-8222-222222222222/file.vtt',
        '11111111-1111-4111-8111-111111111111',
      ),
    ).toThrow(FileStorageError);
  });
});
