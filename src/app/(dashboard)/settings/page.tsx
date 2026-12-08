import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Building2, Cpu, KeyRound, Plug, Shield, Users } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { getAIConfiguration } from '@/lib/ai/config';
import { getServerAuthContext } from '@/lib/auth/session';
import { getEnvReadiness } from '@/lib/security/env';

export const metadata: Metadata = {
  title: 'Settings',
};

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const readiness = getEnvReadiness();
  const aiConfig = getAIConfiguration();
  const auth = await getServerAuthContext();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workspace Settings"
        description="Manage your personal profile, organization team, Gemini AI configuration, integrations, and security."
        status="implemented"
        statusLabel="Auth, Org & Gemini Active"
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-beige">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-olive" aria-hidden="true" />
                Account &amp; Profile
              </CardTitle>
              <Badge tone="sage">Connected</Badge>
            </div>
            <CardDescription>
              Supabase Auth session and personal profile settings.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-4 text-sm text-graphite">
            <p>
              Signed in as:{' '}
              <span className="font-medium text-charcoal">
                {auth.user?.fullName || auth.user?.email}
              </span>
            </p>
            <p className="text-xs text-muted">{auth.user?.email}</p>
            <Link href="/settings/profile" className="inline-block">
              <Button variant="outline" size="sm">
                Edit Profile
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-beige">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4 text-olive" aria-hidden="true" />
                Organization &amp; Team
              </CardTitle>
              <Badge tone="sage" className="capitalize">
                {auth.activeOrganization?.role ?? 'member'}
              </Badge>
            </div>
            <CardDescription>
              Multi-member workspace access, roles, and invitations.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-4 text-sm text-graphite">
            <p className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-olive" aria-hidden="true" />
              <span className="font-medium text-charcoal">
                {auth.activeOrganization?.name}
              </span>
            </p>
            <p className="text-xs text-muted">
              Slug: <code className="font-mono">{auth.activeOrganization?.slug}</code>
            </p>
            <Link href="/settings/team" className="inline-block">
              <Button variant="outline" size="sm">
                Manage Team &amp; Invitations
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-beige">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-olive" aria-hidden="true" />
                AI Provider Settings (Google Gemini)
              </CardTitle>
              <Badge tone={readiness.geminiConfigured ? 'sage' : 'terracotta'}>
                {readiness.geminiConfigured ? 'Gemini Connected' : 'Key Missing'}
              </Badge>
            </div>
            <CardDescription>
              Server-side @google/genai Interactions API with Zod structured output
              validation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 pt-4 text-sm text-graphite">
            <p>
              Gemini API key:{' '}
              {readiness.geminiConfigured
                ? 'Configured on server (value hidden)'
                : 'Not configured — set GEMINI_API_KEY in .env.local'}
            </p>
            <p className="text-xs text-muted">
              Active model: <code className="font-mono">{aiConfig.geminiModel}</code> ·
              Configured via server environment variables only.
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
            <p>Google Meet live capture: Not connected (scheduled later phase).</p>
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
              Row Level Security, hashed invitation tokens, and server-only credentials.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 pt-4 text-sm text-graphite sm:grid-cols-2">
            <div className="rounded-lg border border-beige bg-canvas p-3">
              <p className="font-medium text-charcoal">Server-Verified Org Context</p>
              <p className="mt-1 text-xs text-muted">
                Active organization switching and role checks are verified against
                PostgreSQL membership records on the server.
              </p>
            </div>
            <div className="rounded-lg border border-beige bg-canvas p-3">
              <p className="font-medium text-charcoal">Hashed Invitation Tokens</p>
              <p className="mt-1 text-xs text-muted">
                Invitation tokens are SHA-256 hashed before storage and expire after 7
                days.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
