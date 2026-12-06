import fs from 'node:fs';
import path from 'node:path';
import { GeminiProviderError, GeminiRequirementProvider } from '../src/lib/ai';

function loadLocalEnv(): void {
  const envPath = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadLocalEnv();

  const hasKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  const configuredModel = process.env.GEMINI_MODEL?.trim() ?? '';

  console.log(`GEMINI_API_KEY configured: ${hasKey ? 'yes' : 'no'}`);
  console.log(`GEMINI_MODEL configured: ${configuredModel || '(missing)'}`);

  if (!hasKey || !configuredModel) {
    console.log('STATUS: SKIPPED (missing server GEMINI_API_KEY or GEMINI_MODEL)');
    process.exit(0);
  }

  const provider = new GeminiRequirementProvider();
  const sampleTranscript =
    '[seg-1 | 00:00:12 | Client Sponsor]: We explicitly approve building weekly CSV shipment exports in Phase 1, and SSO stays deferred until Phase 2.';

  const startedAt = Date.now();
  try {
    const result = await provider.extractFromTranscriptChunk({
      meetingTitle: 'ScopeGuard Live Gemini Smoke Check',
      chunkIndex: 0,
      totalChunks: 1,
      chunkText: sampleTranscript,
    });

    const elapsedMs = Date.now() - startedAt;
    const firstReq = result.parsed.requirements[0];

    console.log('STATUS: PASSED');
    console.log(`Model used: ${result.model}`);
    console.log(`Latency (ms): ${result.latencyMs} (wall ${elapsedMs}ms)`);
    console.log(
      `Token usage: prompt=${result.usage.promptTokens}, output=${result.usage.completionTokens}, total=${result.usage.totalTokens}`,
    );
    console.log(`Extracted count: ${result.parsed.requirements.length}`);
    if (firstReq) {
      console.log(
        `Sample extracted shape: title="${firstReq.title}", category=${firstReq.category}, status=${firstReq.extractionStatus}, quotes=${firstReq.evidenceQuotes.length}`,
      );
    }
  } catch (error) {
    if (error instanceof GeminiProviderError) {
      console.error(
        `STATUS: PROVIDER_FAILURE [${error.code}] (HTTP ${error.statusCode}): ${error.message}`,
      );
      process.exit(2);
    }
    const msg = error instanceof Error ? error.message : String(error);
    console.error(`STATUS: UNEXPECTED_FAILURE: ${msg}`);
    process.exit(1);
  }
}

void main();
