import { z } from 'zod';

const optionalUrlSchema = z
  .string()
  .trim()
  .url('Must be a valid URL.')
  .optional()
  .or(z.literal(''));

const optionalStringSchema = z.string().trim().optional().or(z.literal(''));

export const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: optionalUrlSchema,
  NEXT_PUBLIC_SUPABASE_URL: optionalUrlSchema,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: optionalStringSchema,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalStringSchema,
});

export const serverEnvSchema = clientEnvSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: optionalStringSchema,
  GEMINI_API_KEY: optionalStringSchema,
  GEMINI_MODEL: optionalStringSchema,
  OPENROUTER_API_KEY: optionalStringSchema,
  OPENROUTER_MODEL: optionalStringSchema,
  WHISPER_API_URL: optionalUrlSchema,
  WHISPER_API_KEY: optionalStringSchema,
});

export interface EnvReadiness {
  supabaseConfigured: boolean;
  supabaseAdminConfigured: boolean;
  geminiConfigured: boolean;
  openRouterConfigured: boolean;
  whisperConfigured: boolean;
  appUrlConfigured: boolean;
}

export interface EnvValidationReport {
  valid: boolean;
  issues: string[];
  readiness: EnvReadiness;
}

export interface SupabasePublicConfig {
  url: string;
  publishableKey: string;
}

/**
 * Resolves and validates the public Supabase URL and publishable key for browser
 * and SSR clients. Throws an actionable error if missing or malformed.
 */
export function getSupabasePublicConfig(
  env: Record<string, string | undefined> = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  },
): SupabasePublicConfig {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey =
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL. Add it to .env.local (e.g. https://wcgfcrjbsjnzyntcwslh.supabase.co).',
    );
  }

  const urlCheck = z.string().url().safeParse(url);
  if (!urlCheck.success) {
    throw new Error(
      'Invalid NEXT_PUBLIC_SUPABASE_URL. Expected a valid https:// Supabase project URL.',
    );
  }

  if (!publishableKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Add your Supabase publishable key to .env.local.',
    );
  }

  return { url, publishableKey };
}

/**
 * Validates public client environment variables using Zod without exposing secrets.
 */
export function validateClientEnv(
  env: Record<string, string | undefined> = {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  },
): { valid: boolean; issues: string[] } {
  const parsed = clientEnvSchema.safeParse(env);
  if (parsed.success) return { valid: true, issues: [] };
  return {
    valid: false,
    issues: parsed.error.issues.map(
      (issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`,
    ),
  };
}

/**
 * Validates server and client environment variables using Zod without returning secret values.
 */
export function validateServerEnv(
  env: Record<string, string | undefined> = process.env,
): EnvValidationReport {
  assertServerRuntime('validateServerEnv');
  const parsed = serverEnvSchema.safeParse(env);
  const issues = parsed.success
    ? []
    : parsed.error.issues.map(
        (issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`,
      );

  return {
    valid: parsed.success,
    issues,
    readiness: getEnvReadiness(env),
  };
}

/**
 * Checks environment variable presence without ever returning or logging secret values.
 */
export function getEnvReadiness(
  env: Record<string, string | undefined> = process.env,
): EnvReadiness {
  const hasPublicKey = Boolean(
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  return {
    supabaseConfigured: Boolean(env.NEXT_PUBLIC_SUPABASE_URL && hasPublicKey),
    supabaseAdminConfigured: Boolean(
      env.NEXT_PUBLIC_SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY,
    ),
    geminiConfigured: Boolean(env.GEMINI_API_KEY),
    openRouterConfigured: Boolean(env.OPENROUTER_API_KEY),
    whisperConfigured: Boolean(env.WHISPER_API_URL && env.WHISPER_API_KEY),
    appUrlConfigured: Boolean(env.NEXT_PUBLIC_APP_URL),
  };
}

export function assertServerRuntime(context: string): void {
  if (typeof window !== 'undefined') {
    throw new Error(`${context} is server-only and must never run in the browser.`);
  }
}
