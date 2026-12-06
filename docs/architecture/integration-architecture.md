# Integration Architecture

## Transcription Services

- **Interface**: `TranscriptionProvider` (`src/lib/transcription/types.ts`)
- **Planned Adapter**: `WhisperTranscriptionAdapter` (`src/lib/transcription/whisper-adapter.ts`) configured via `WHISPER_API_URL` and `WHISPER_API_KEY`.
- **Current Status**: Interface scaffolded; audio transcription is planned for Phase 3.

## External Meeting Integrations

- **Google Meet**: Placeholder service in `src/services/integrations/google-meet.service.ts` explicitly marked `planned / not connected`.
- Live meeting participation or automated meeting ingestion is NOT implemented in Phase 1 and is scheduled for Phase 9.
