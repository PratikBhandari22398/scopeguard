export interface TranscriptionSegment {
  startSeconds: number;
  endSeconds: number;
  speaker: string | null;
  text: string;
}

export interface TranscriptionRequest {
  storagePath: string;
  mimeType: string;
  languageHint?: string;
}

export interface TranscriptionResult {
  providerId: string;
  text: string;
  segments: TranscriptionSegment[];
  durationSeconds: number | null;
}

export interface TranscriptionProvider {
  readonly id: string;
  isConfigured(): boolean;
  transcribeAudio(request: TranscriptionRequest): Promise<TranscriptionResult>;
}
