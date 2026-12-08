import Link from 'next/link';
import {
  ArrowRight,
  GitCompareArrows,
  History,
  MessagesSquare,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { APP_CONFIG } from '@/config/app.config';

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-canvas text-charcoal">
      <header className="border-b border-beige bg-surface">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-charcoal text-surface">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="truncate text-base font-semibold tracking-tight">
              {APP_CONFIG.name}
            </span>
          </div>
          <nav aria-label="Primary" className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="sm">
                <span className="sm:hidden">Workspace</span>
                <span className="hidden sm:inline">Open Workspace</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16"
      >
        <div className="max-w-3xl space-y-5">
          <Badge tone="olive">AI Scope Intelligence Platform</Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-charcoal sm:text-5xl">
            {APP_CONFIG.tagline}
          </h1>
          <p className="text-base leading-relaxed text-graphite sm:text-lg">
            ScopeGuard transforms unstructured client conversations into structured
            project requirements, maintains persistent project memory, tracks decisions
            and evidence, and identifies scope changes against an approved baseline.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/dashboard">
              <Button size="lg">
                Open Dashboard
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </Link>
            <Link href="/projects">
              <Button variant="outline" size="lg">
                View Projects Workspace
              </Button>
            </Link>
          </div>
        </div>

        <section
          aria-label="Core intelligence engines"
          className="mt-14 grid gap-5 md:grid-cols-3"
        >
          <Card>
            <CardHeader>
              <MessagesSquare className="h-5 w-5 text-olive" aria-hidden="true" />
              <CardTitle className="mt-2">1. Meeting-to-Scope Intelligence</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted">
              Turns meeting transcripts into structured requirements, deliverables,
              acceptance criteria, and action items with schema-validated AI pipelines.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <History className="h-5 w-5 text-olive" aria-hidden="true" />
              <CardTitle className="mt-2">2. Evidence &amp; Decision Memory</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted">
              Links every requirement to verbatim speaker quotes and preserves a
              chronological decision ledger across meetings.
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <GitCompareArrows className="h-5 w-5 text-terracotta" aria-hidden="true" />
              <CardTitle className="mt-2">3. Scope Change Intelligence</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted">
              Detects additions, modifications, removals, and contradictions against
              immutable approved scope baselines.
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}
