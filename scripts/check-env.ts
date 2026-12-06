import fs from 'node:fs';
import path from 'node:path';
import { validateServerEnv } from '../src/lib/security/env';

const REQUIRED_ENV_KEYS = [
  'NEXT_PUBLIC_APP_URL',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'OPENROUTER_API_KEY',
  'OPENROUTER_MODEL',
  'WHISPER_API_URL',
  'WHISPER_API_KEY',
] as const;

function loadDotEnvIfPresent(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) return {};
  const result: Record<string, string> = {};
  const content = fs.readFileSync(filePath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (key) result[key] = val;
  }
  return result;
}

function main() {
  const cwd = process.cwd();
  const envLocalPath = path.join(cwd, '.env.local');
  const localVars = loadDotEnvIfPresent(envLocalPath);

  console.log('ScopeGuard Environment Check (secret values are never printed):');
  console.log(`- .env.local present: ${fs.existsSync(envLocalPath) ? 'yes' : 'no'}`);

  let configuredCount = 0;
  for (const key of REQUIRED_ENV_KEYS) {
    const value = process.env[key] ?? localVars[key] ?? '';
    const isSet = value.length > 0;
    if (isSet) configuredCount += 1;
    console.log(`  - ${key}: ${isSet ? 'configured' : 'missing'}`);
  }

  const mergedEnv: Record<string, string | undefined> = { ...localVars, ...process.env };
  const validation = validateServerEnv(mergedEnv);

  console.log(`\nZod schema validation: ${validation.valid ? 'passed' : 'failed'}`);
  if (!validation.valid) {
    validation.issues.forEach((issue) => console.error(`  - ${issue}`));
    process.exit(1);
  }

  console.log(
    `\nSummary: ${configuredCount}/${REQUIRED_ENV_KEYS.length} environment variables configured.`,
  );
  console.log(
    'Note: Missing keys are expected during Phase 1 foundation preview before Supabase/OpenRouter setup.',
  );
}

main();
