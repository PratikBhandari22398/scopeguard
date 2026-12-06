import fs from 'node:fs';
import path from 'node:path';

const REQUIRED_PATHS = [
  'package.json',
  'tsconfig.json',
  'next.config.ts',
  '.env.example',
  '.gitignore',
  'README.md',
  'SECURITY.md',
  'supabase/migrations/20261206000001_initial_schema.sql',
  'src/app/layout.tsx',
  'src/app/api/health/route.ts',
  'src/lib/ai/openrouter-provider.ts',
  'src/lib/supabase/server.ts',
  'docs/api/api-contracts.md',
  'docs/development/two-developer-workflow.md',
];

const EXPECTED_ENV_EXAMPLE_KEYS = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'OPENROUTER_API_KEY',
  'OPENROUTER_MODEL',
  'WHISPER_API_URL',
  'WHISPER_API_KEY',
  'NEXT_PUBLIC_APP_URL',
];

function main() {
  const cwd = process.cwd();
  const missingPaths = REQUIRED_PATHS.filter(
    (rel) => !fs.existsSync(path.join(cwd, rel)),
  );

  if (missingPaths.length > 0) {
    console.error('Missing required ScopeGuard foundation files:');
    missingPaths.forEach((p) => console.error(`  - ${p}`));
    process.exit(1);
  }

  const envExample = fs.readFileSync(path.join(cwd, '.env.example'), 'utf8');
  const missingEnvKeys = EXPECTED_ENV_EXAMPLE_KEYS.filter(
    (key) => !envExample.includes(`${key}=`),
  );

  if (missingEnvKeys.length > 0) {
    console.error('.env.example is missing expected placeholder keys:');
    missingEnvKeys.forEach((k) => console.error(`  - ${k}`));
    process.exit(1);
  }

  console.log('ScopeGuard project validation passed.');
}

main();
