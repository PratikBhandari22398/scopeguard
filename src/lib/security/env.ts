export interface EnvReadiness {
  supabaseConfigured: boolean;
  supabaseAdminConfigured: boolean;
  openRouterConfigured: boolean;
  whisperConfigured: boolean;
  appUrlConfigured: boolean;
}

/**
 * Checks environment variable presence without ever returning or logging secret values.
 */
export function getEnvReadiness(): EnvReadiness {
  return {
    supabaseConfigured: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    ),
    supabaseAdminConfigured: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
    ),
    openRouterConfigured: Boolean(process.env.OPENROUTER_API_KEY),
    whisperConfigured: Boolean(
      process.env.WHISPER_API_URL && process.env.WHISPER_API_KEY,
    ),
    appUrlConfigured: Boolean(process.env.NEXT_PUBLIC_APP_URL),
  };
}

export function assertServerRuntime(context: string): void {
  if (typeof window !== 'undefined') {
    throw new Error(`${context} is server-only and must never run in the browser.`);
  }
}
