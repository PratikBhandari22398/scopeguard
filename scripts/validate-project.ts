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
  'supabase/migrations/20261206000002_multi_tenant_rbac_and_project_access.sql',
  'supabase/migrations/20261206000003_org_onboarding_and_invitations.sql',
  'supabase/migrations/20261206000004_core_project_management.sql',
  'supabase/migrations/20261206000005_meeting_management_and_transcript_ingestion.sql',
  'supabase/migrations/20261206000006_ai_requirement_extraction.sql',
  'src/app/layout.tsx',
  'src/app/api/health/route.ts',
  'src/lib/ai/openrouter-provider.ts',
  'src/lib/supabase/client.ts',
  'src/lib/supabase/server.ts',
  'src/lib/supabase/types.ts',
  'docs/api/api-contracts.md',
  'docs/development/two-developer-workflow.md',
];

const EXPECTED_ENV_EXAMPLE_KEYS = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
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
