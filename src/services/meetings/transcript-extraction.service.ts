import mammoth from 'mammoth';
import { extractText as extractPdfPages } from 'unpdf';
import {
  extractFileExtension,
  validateFileBufferSignature,
  validateMeetingUploadFile,
} from '@/lib/security/upload';
import {
  TranscriptParseError,
  TranscriptParser,
  type ParsedTranscriptResult,
  type TranscriptInputFormat,
} from './transcript-parser';

export class TranscriptExtractionError extends Error {
  readonly code: string;

  constructor(message: string, code = 'EXTRACTION_FAILED') {
    super(message);
    this.name = 'TranscriptExtractionError';
    this.code = code;
  }
}

export interface ExtractSourceInput {
  filename: string;
  mimeType: string;
  size: number;
  buffer: Uint8Array;
}

export interface ExtractedSourceOutput {
  kind: 'transcript' | 'document' | 'audio';
  extension: string;
  canonicalMimeType: string;
  rawText: string | null;
  parsed: ParsedTranscriptResult | null;
}

function mapExtensionToFormat(extension: string): TranscriptInputFormat {
  switch (extension) {
    case '.vtt':
      return 'vtt';
    case '.srt':
      return 'srt';
    case '.pdf':
      return 'pdf';
    case '.docx':
      return 'docx';
    case '.md':
      return 'md';
    case '.json':
      return 'json';
    default:
      return 'txt';
  }
}

export class TranscriptExtractionService {
  constructor(private readonly parser = new TranscriptParser()) {}

  async extract(input: ExtractSourceInput): Promise<ExtractedSourceOutput> {
    const fileValidation = validateMeetingUploadFile({
      name: input.filename,
      size: input.size,
      type: input.mimeType,
    });

    if (!fileValidation.valid || fileValidation.kind === 'unknown') {
      throw new TranscriptExtractionError(
        fileValidation.error ?? 'Unsupported or invalid upload file.',
        'INVALID_UPLOAD_FILE',
      );
    }

    const extension = fileValidation.extension ?? extractFileExtension(input.filename);
    const canonicalMimeType = fileValidation.canonicalMimeType ?? input.mimeType;

    const sigCheck = validateFileBufferSignature(extension, input.buffer);
    if (!sigCheck.valid) {
      throw new TranscriptExtractionError(
        sigCheck.error ?? 'File signature failed validation.',
        'INVALID_FILE_SIGNATURE',
      );
    }

    if (fileValidation.kind === 'audio') {
      return {
        kind: 'audio',
        extension,
        canonicalMimeType,
        rawText: null,
        parsed: null,
      };
    }

    const format = mapExtensionToFormat(extension);
    let rawText = '';
    let extractedBy = 'utf8-decoder';

    try {
      if (extension === '.pdf') {
        extractedBy = 'unpdf';
        rawText = await this.extractPdfText(input.buffer);
      } else if (extension === '.docx') {
        extractedBy = 'mammoth';
        rawText = await this.extractDocxText(input.buffer);
      } else {
        rawText = new TextDecoder('utf-8', { fatal: false }).decode(input.buffer);
        extractedBy = `utf8-${format}`;
      }
    } catch (error) {
      if (error instanceof TranscriptExtractionError) throw error;
      const reason =
        error instanceof Error ? error.message : 'Unexpected extraction failure.';
      throw new TranscriptExtractionError(
        `Failed to extract readable text from ${extension.toUpperCase()} file: ${reason}`,
        'TEXT_EXTRACTION_ERROR',
      );
    }

    if (!rawText.trim()) {
      throw new TranscriptExtractionError(
        `No readable text was found inside this ${extension.toUpperCase()} file.`,
        'EMPTY_EXTRACTED_TEXT',
      );
    }

    try {
      const parsed = this.parser.parse(rawText, {
        format,
        originalFilename: input.filename,
        mimeType: canonicalMimeType,
        fileSizeBytes: input.size,
        extractedBy,
      });

      return {
        kind: fileValidation.kind,
        extension,
        canonicalMimeType,
        rawText,
        parsed,
      };
    } catch (error) {
      if (error instanceof TranscriptParseError) {
        throw new TranscriptExtractionError(error.message, 'TRANSCRIPT_PARSE_ERROR');
      }
      throw error;
    }
  }

  private async extractPdfText(buffer: Uint8Array): Promise<string> {
    const result = await extractPdfPages(new Uint8Array(buffer), {
      mergePages: false,
    });
    const pages = Array.isArray(result.text)
      ? result.text
      : typeof result.text === 'string'
        ? [result.text]
        : [];
    const combined = pages
      .map((pageText) => pageText.trim())
      .filter((pageText) => pageText.length > 0)
      .join('\n\n');

    if (!combined) {
      throw new TranscriptExtractionError(
        'No selectable text could be extracted from this PDF. If it is a scanned document, convert it with OCR or upload TXT/DOCX.',
        'PDF_NO_SELECTABLE_TEXT',
      );
    }

    return combined;
  }

  private async extractDocxText(buffer: Uint8Array): Promise<string> {
    const result = await mammoth.extractRawText({
      buffer: Buffer.from(buffer),
    });
    const extracted = (result.value ?? '').trim();

    if (!extracted) {
      throw new TranscriptExtractionError(
        'No readable text paragraphs could be extracted from this DOCX document.',
        'DOCX_EMPTY_TEXT',
      );
    }

    return extracted;
  }
}
