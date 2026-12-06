import { assertServerRuntime } from '@/lib/security/env';
import type {
  TranscriptionProvider,
  TranscriptionRequest,
  TranscriptionResult,
} from './types';

/**
 * Whisper-compatible transcription adapter interface.
 * Audio transcription and live meeting participation are NOT yet implemented;
 * this adapter prepares the contract for Phase 3.
 */
export class WhisperTranscriptionAdapter implements TranscriptionProvider {
  readonly id = 'whisper-compatible';

  isConfigured(): boolean {
    return Boolean(process.env.WHISPER_API_URL && process.env.WHISPER_API_KEY);
  }

  async transcribeAudio(_request: TranscriptionRequest): Promise<TranscriptionResult> {
    assertServerRuntime('WhisperTranscriptionAdapter');

    if (!this.isConfigured()) {
      throw new Error(
        'Whisper transcription service is not configured. Set WHISPER_API_URL and WHISPER_API_KEY.',
      );
    }

    throw new Error(
      'Whisper audio transcription pipeline is planned for Phase 3 and is not yet implemented.',
    );
  }
}
