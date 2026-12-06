import type { Metadata } from 'next';
import { Building2, Cpu, KeyRound, Plug, Shield } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getEnvReadiness } from '@/lib/security/env';

export const metadata: Metadata = {
  title: 'Settings',
};

export const dynamic = 'force-dynamic';

export default function SettingsPage() {
  const readiness = getEnvReadiness();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workspace Settings"
        description="Configuration overview for account, organization, OpenRouter AI gateway, external integrations, and security."
        status="scaffolded"
        statusLabel="Configuration Placeholders"
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-beige">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-olive" aria-hidden="true" />
                Account Settings
              </CardTitle>
              <Badge tone="beige">Planned · Phase 2</Badge>
            </div>
            <CardDescription>
              Supabase Auth profile management and session controls.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 pt-4 text-sm text-graphite">
            <p>Authentication status: Not connected (demo workspace mode).</p>
            <p className="text-xs text-muted">
              Supabase client configured:{' '}
              {readiness.supabaseConfigured ? 'Yes (env present)' : 'No (env missing)'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-beige">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-olive" aria-hidden="true" />
                Organization Settings
              </CardTitle>
              <Badge tone="beige">Planned · Phase 2</Badge>
            </div>
            <CardDescription>
              Multi-member workspace access, roles, and project ownership.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 pt-4 text-sm text-graphite">
            <p>Organization isolation enforced via PostgreSQL RLS policies.</p>
            <p className="text-xs text-muted">
              Member invitations and role management activate after Phase 2 migrations.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-beige">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-olive" aria-hidden="true" />
                AI Provider Settings (OpenRouter)
              </CardTitle>
              <Badge tone="olive">Provider Interface Ready</Badge>
            </div>
            <CardDescription>
              Server-side OpenRouter gateway and Zod structured output validation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 pt-4 text-sm text-graphite">
            <p>
              OpenRouter API key:{' '}
              {readiness.openRouterConfigured
                ? 'Configured on server (value hidden)'
                : 'Not configured (using safe MockAIProvider for tests only)'}
            </p>
            <p className="text-xs text-muted">
              Model routing is configured via server environment variables — never
              hardcoded in frontend code.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-beige">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Plug className="h-4 w-4 text-terracotta" aria-hidden="true" />
                Integration Settings
              </CardTitle>
              <Badge tone="terracotta">Planned · Not Connected</Badge>
            </div>
            <CardDescription>
              Google Meet capture and Whisper-compatible audio transcription.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 pt-4 text-sm text-graphite">
            <p>Google Meet live capture: Not connected (scheduled Phase 9).</p>
            <p className="text-xs text-muted">
              Whisper API configured:{' '}
              {readiness.whisperConfigured ? 'Yes (adapter ready)' : 'No'}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="border-b border-beige">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-olive" aria-hidden="true" />
                Security &amp; Compliance Guardrails
              </CardTitle>
              <Badge tone="sage">Active Baseline</Badge>
            </div>
            <CardDescription>
              Core security controls baked into the Phase 1 foundation.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 pt-4 text-sm text-graphite sm:grid-cols-2">
            <div className="rounded-lg border border-beige bg-canvas p-3">
              <p className="font-medium text-charcoal">Server-Only Secrets</p>
              <p className="mt-1 text-xs text-muted">
                Service-role and AI keys are blocked from browser execution via runtime
                guards.
              </p>
            </div>
            <div className="rounded-lg border border-beige bg-canvas p-3">
              <p className="font-medium text-charcoal">Untrusted AI Outputs</p>
              <p className="mt-1 text-xs text-muted">
                All AI payloads must pass Zod schemas before entering application state.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
