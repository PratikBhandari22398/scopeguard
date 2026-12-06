export interface ExternalMeetingIntegrationStatus {
  provider: 'google_meet';
  connected: false;
  implementationStatus: 'planned';
  notes: string;
}

/**
 * Google Meet integration adapter placeholder.
 * Live meeting participation and automatic Google Meet ingestion are NOT implemented
 * in Phase 1 and are scheduled for Phase 9.
 */
export class GoogleMeetIntegrationService {
  getStatus(): ExternalMeetingIntegrationStatus {
    return {
      provider: 'google_meet',
      connected: false,
      implementationStatus: 'planned',
      notes:
        'Google Meet integration is planned for Phase 9. Use manual transcript uploads for Phase 3 testing.',
    };
  }
}
