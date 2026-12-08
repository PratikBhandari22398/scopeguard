'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  FileText,
  GitBranch,
  Lock,
  MessageSquareQuote,
  Scale,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { ScopeGuardLogo } from '@/components/shared/scope-guard-logo';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils/cn';

type DemoTab = 'meeting' | 'requirements' | 'decisions' | 'scope' | 'brief';

interface DemoRequirement {
  id: string;
  code: string;
  title: string;
  category: string;
  confidence: number;
  status: 'confirmed' | 'unclear' | 'rejected';
  quote: string;
  speaker: string;
  timestamp: string;
}

interface DemoDecision {
  id: string;
  title: string;
  rationale: string;
  owner: string;
  status: 'accepted' | 'proposed' | 'rejected';
  quote: string;
}

interface DemoScopeChange {
  id: string;
  title: string;
  classification: 'addition' | 'contradiction';
  impact: string;
  proposedText: string;
  quote: string;
  reviewStatus: 'pending_review' | 'approved' | 'rejected';
}

const INITIAL_REQUIREMENTS: DemoRequirement[] = [
  {
    id: 'req-1',
    code: 'REQ-014',
    title: 'Okta SAML 2.0 Single Sign-On for Enterprise Tenants',
    category: 'Integrations',
    confidence: 94,
    status: 'confirmed',
    quote: 'We cannot go live without Okta SAML SSO, and SCIM sync can wait for Phase 2.',
    speaker: 'Maya Patel (Client VP)',
    timestamp: '00:14:22',
  },
  {
    id: 'req-2',
    code: 'REQ-015',
    title: 'Weekly CSV Export for Finance Audits',
    category: 'Deliverable',
    confidence: 91,
    status: 'confirmed',
    quote: 'Weekly CSV exports are mandatory for Phase 1 finance audits.',
    speaker: 'Rahul Verma (Finance Lead)',
    timestamp: '00:18:05',
  },
  {
    id: 'req-3',
    code: 'REQ-016',
    title: 'Custom Role-Based PDF Watermarking',
    category: 'Unclear',
    confidence: 72,
    status: 'unclear',
    quote: 'Maybe we should watermark exported PDFs, let us confirm with legal.',
    speaker: 'Maya Patel (Client VP)',
    timestamp: '00:24:41',
  },
];

const INITIAL_DECISIONS: DemoDecision[] = [
  {
    id: 'dec-1',
    title: 'Defer SCIM Group Sync to Phase 2',
    rationale: 'Keeps Phase 1 launch within the 6-week UAT deadline.',
    owner: 'Maya Patel',
    status: 'accepted',
    quote: 'SCIM sync can wait for Phase 2 so we hit our April launch.',
  },
  {
    id: 'dec-2',
    title: 'Standardize on Stripe for Phase 1 Billing',
    rationale: 'Client confirmed Stripe webhook integration over Razorpay.',
    owner: 'Engineering Lead',
    status: 'accepted',
    quote: 'Let us stick with Stripe for Phase 1 billing.',
  },
];

const INITIAL_SCOPE_CHANGES: DemoScopeChange[] = [
  {
    id: 'sc-1',
    title: 'Include SCIM Provisioning in Phase 1',
    classification: 'contradiction',
    impact: '+2 weeks engineering · Conflicts with accepted decision & Baseline v1.0',
    proposedText: 'Add automated Okta SCIM directory sync before UAT sign-off.',
    quote: 'Actually, can we squeeze SCIM provisioning into Phase 1 too?',
    reviewStatus: 'pending_review',
  },
  {
    id: 'sc-2',
    title: 'Multi-Currency Invoice Formatting',
    classification: 'addition',
    impact: '+4 days frontend & PDF export template updates',
    proposedText: 'Support EUR and GBP currency formatting on weekly CSV/PDF exports.',
    quote: 'Our UK subsidiary will also need GBP totals on the weekly export.',
    reviewStatus: 'pending_review',
  },
];

export function InteractiveDemoWorkspace() {
  const [activeTab, setActiveTab] = React.useState<DemoTab>('meeting');
  const [requirements, setRequirements] = React.useState(INITIAL_REQUIREMENTS);
  const [decisions, setDecisions] = React.useState(INITIAL_DECISIONS);
  const [scopeChanges, setScopeChanges] = React.useState(INITIAL_SCOPE_CHANGES);

  const confirmedCount = requirements.filter((r) => r.status === 'confirmed').length;
  const pendingScopeCount = scopeChanges.filter(
    (s) => s.reviewStatus === 'pending_review',
  ).length;

  function updateReqStatus(id: string, status: DemoRequirement['status']) {
    setRequirements((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  }

  function updateDecisionStatus(id: string, status: DemoDecision['status']) {
    setDecisions((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)));
  }

  function updateScopeStatus(id: string, reviewStatus: DemoScopeChange['reviewStatus']) {
    setScopeChanges((prev) =>
      prev.map((s) => (s.id === id ? { ...s, reviewStatus } : s)),
    );
  }

  const tabs: Array<{
    id: DemoTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'meeting', label: 'Meeting Intelligence', icon: Sparkles },
    { id: 'requirements', label: 'Requirements', icon: ClipboardList },
    { id: 'decisions', label: 'Decision Log', icon: Scale },
    { id: 'scope', label: 'Scope Guard Diffs', icon: GitBranch },
    { id: 'brief', label: 'Project Brief', icon: FileText },
  ];

  return (
    <div className="min-h-dvh bg-canvas bg-dot-grid text-charcoal">
      <header className="sticky top-0 z-30 border-b-2 border-charcoal bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="shrink-0">
              <ScopeGuardLogo subtitle="Interactive Demo" />
            </Link>
            <Badge tone="lavender" className="hidden sm:inline-flex">
              NO ACCOUNT REQUIRED · SAMPLE WORKSPACE
            </Badge>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'sm' }),
                'hover-editorial-sm',
              )}
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className={cn(
                buttonVariants({ variant: 'default', size: 'sm' }),
                'hover-editorial-sm',
              )}
            >
              Create Free Workspace
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {/* Sandbox Banner */}
        <div className="flex flex-col gap-3 rounded-2xl border-2 border-charcoal bg-lavender/45 p-5 shadow-editorial sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="charcoal">MERIDIAN PORTAL · DEMO</Badge>
              <Badge tone="sage">
                <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
                Baseline v1.0 Locked
              </Badge>
            </div>
            <h1 className="text-xl font-extrabold text-charcoal sm:text-2xl">
              Interactive ScopeGuard Workspace
            </h1>
            <p className="text-xs text-graphite sm:text-sm">
              Explore meeting intelligence, review requirements, approve/reject scope
              changes, and inspect the living brief — all client-side with zero sign-in.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setRequirements(INITIAL_REQUIREMENTS);
              setDecisions(INITIAL_DECISIONS);
              setScopeChanges(INITIAL_SCOPE_CHANGES);
            }}
          >
            Reset Demo State
          </Button>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="hover-editorial-sm rounded-xl border-2 border-charcoal bg-surface p-4 shadow-editorial-sm">
            <p className="font-mono text-[11px] font-bold uppercase text-muted">
              Confirmed Scope
            </p>
            <p className="mt-1 text-2xl font-extrabold text-charcoal">
              {confirmedCount} / {requirements.length}
            </p>
          </div>
          <div className="hover-editorial-sm rounded-xl border-2 border-charcoal bg-surface p-4 shadow-editorial-sm">
            <p className="font-mono text-[11px] font-bold uppercase text-muted">
              Decisions Logged
            </p>
            <p className="mt-1 text-2xl font-extrabold text-charcoal">
              {decisions.length}
            </p>
          </div>
          <div className="hover-editorial-sm rounded-xl border-2 border-charcoal bg-surface p-4 shadow-editorial-sm">
            <p className="font-mono text-[11px] font-bold uppercase text-muted">
              Pending Scope Alerts
            </p>
            <p className="mt-1 text-2xl font-extrabold text-terracotta">
              {pendingScopeCount}
            </p>
          </div>
          <div className="hover-editorial-sm rounded-xl border-2 border-charcoal bg-surface p-4 shadow-editorial-sm">
            <p className="font-mono text-[11px] font-bold uppercase text-muted">
              Evidence Quotes
            </p>
            <p className="mt-1 text-2xl font-extrabold text-charcoal">
              {requirements.length + decisions.length}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Demo workspace tabs"
          className="flex flex-wrap gap-2 rounded-xl border-2 border-charcoal bg-ivory p-2"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition',
                  active
                    ? 'border-2 border-charcoal bg-lavender text-charcoal shadow-editorial-sm'
                    : 'border border-transparent text-graphite hover:bg-surface',
                )}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'meeting' ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader className="border-b border-beige">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    Sprint Alignment Call — AI Summary
                  </CardTitle>
                  <Badge tone="sage">Transcript Ready</Badge>
                </div>
                <CardDescription>
                  Attendees: Maya Patel (Client VP), Rahul Verma (Finance), Engineering
                  Lead
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-5 text-sm text-graphite">
                <p>
                  Stakeholders confirmed Okta SAML 2.0 SSO and weekly finance CSV exports
                  as mandatory Phase 1 deliverables. SCIM directory sync was explicitly
                  deferred to Phase 2, though a follow-up question was raised about UK
                  multi-currency formatting.
                </p>
                <div className="rounded-xl border border-beige bg-canvas p-4 font-mono text-xs">
                  <p className="font-bold text-deep-purple">
                    ORIGINAL TRANSCRIPT EXCERPT
                  </p>
                  <p className="mt-2">
                    <strong>[00:14:22] Maya Patel:</strong> &ldquo;We cannot go live
                    without Okta SAML SSO, and SCIM sync can wait for Phase 2.&rdquo;
                  </p>
                  <p className="mt-1.5">
                    <strong>[00:18:05] Rahul Verma:</strong> &ldquo;Weekly CSV exports are
                    mandatory for Phase 1 finance audits.&rdquo;
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader className="border-b border-beige">
                <CardTitle className="text-base">Governance Rule</CardTitle>
                <CardDescription>
                  AI organizes evidence — humans always approve scope.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 pt-5 text-xs text-graphite">
                <div className="rounded-lg border border-beige bg-ivory p-3">
                  <p className="font-bold text-charcoal">1. Verbatim Quotes Only</p>
                  <p className="mt-1">
                    Every extracted item links to the exact speaker turn in the
                    transcript.
                  </p>
                </div>
                <div className="rounded-lg border border-beige bg-ivory p-3">
                  <p className="font-bold text-charcoal">2. Append-Only Decisions</p>
                  <p className="mt-1">
                    Changing a decision status records a new audit entry without erasing
                    history.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : null}

        {activeTab === 'requirements' ? (
          <Card>
            <CardHeader className="border-b border-beige">
              <CardTitle className="text-base">
                Extracted Requirements (Click to Review)
              </CardTitle>
              <CardDescription>
                AI confidence is advisory only. Confirm, mark unclear, or reject items.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-5">
              {requirements.map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl border border-beige bg-canvas p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        tone={
                          req.status === 'confirmed'
                            ? 'olive'
                            : req.status === 'rejected'
                              ? 'terracotta'
                              : 'lavender'
                        }
                      >
                        {req.status}
                      </Badge>
                      <Badge tone="beige">{req.category}</Badge>
                      <span className="font-mono text-xs text-muted">{req.code}</span>
                    </div>
                    <span className="text-[11px] text-muted">
                      AI confidence: {req.confidence}% (advisory)
                    </span>
                  </div>
                  <p className="text-sm font-bold text-charcoal">{req.title}</p>
                  <blockquote className="rounded-lg border-l-2 border-olive bg-surface px-3 py-2 text-xs italic text-muted">
                    <MessageSquareQuote
                      className="mr-1.5 inline h-3.5 w-3.5 text-olive"
                      aria-hidden="true"
                    />
                    &ldquo;{req.quote}&rdquo; — {req.speaker} ({req.timestamp})
                  </blockquote>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => updateReqStatus(req.id, 'confirmed')}
                    >
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-olive"
                        aria-hidden="true"
                      />
                      Confirm
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => updateReqStatus(req.id, 'unclear')}
                    >
                      Needs Clarification
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => updateReqStatus(req.id, 'rejected')}
                    >
                      <XCircle
                        className="h-3.5 w-3.5 text-terracotta"
                        aria-hidden="true"
                      />
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {activeTab === 'decisions' ? (
          <Card>
            <CardHeader className="border-b border-beige">
              <CardTitle className="text-base">Decision Log</CardTitle>
              <CardDescription>
                Immutable record of key client and architectural choices.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-5">
              {decisions.map((dec) => (
                <div
                  key={dec.id}
                  className="rounded-xl border border-beige bg-canvas p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge
                      tone={
                        dec.status === 'accepted'
                          ? 'olive'
                          : dec.status === 'rejected'
                            ? 'terracotta'
                            : 'lavender'
                      }
                    >
                      {dec.status}
                    </Badge>
                    <span className="text-xs text-muted">Owner: {dec.owner}</span>
                  </div>
                  <p className="text-sm font-bold text-charcoal">{dec.title}</p>
                  <p className="text-xs text-graphite">{dec.rationale}</p>
                  <blockquote className="rounded-lg border-l-2 border-olive bg-surface px-3 py-2 text-xs italic text-muted">
                    &ldquo;{dec.quote}&rdquo;
                  </blockquote>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => updateDecisionStatus(dec.id, 'accepted')}
                    >
                      Accept
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => updateDecisionStatus(dec.id, 'proposed')}
                    >
                      Reopen
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => updateDecisionStatus(dec.id, 'rejected')}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {activeTab === 'scope' ? (
          <Card>
            <CardHeader className="border-b border-beige">
              <CardTitle className="text-base">
                Scope Change Detection vs Baseline v1.0
              </CardTitle>
              <CardDescription>
                Approve or reject flagged changes — locked baselines are never altered
                automatically.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 pt-5">
              {scopeChanges.map((sc) => (
                <div
                  key={sc.id}
                  className="rounded-xl border border-beige bg-canvas p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        tone={
                          sc.reviewStatus === 'approved'
                            ? 'olive'
                            : sc.reviewStatus === 'rejected'
                              ? 'terracotta'
                              : 'lavender'
                        }
                      >
                        {sc.reviewStatus.replace('_', ' ')}
                      </Badge>
                      <Badge tone="terracotta">
                        <AlertTriangle className="mr-1 h-3 w-3" aria-hidden="true" />
                        {sc.classification}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-sm font-bold text-charcoal">{sc.title}</p>
                  <p className="text-xs text-graphite">{sc.proposedText}</p>
                  <p className="text-xs font-medium text-terracotta">
                    Impact: {sc.impact}
                  </p>
                  <blockquote className="rounded-lg border-l-2 border-terracotta bg-surface px-3 py-2 text-xs italic text-muted">
                    &ldquo;{sc.quote}&rdquo;
                  </blockquote>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => updateScopeStatus(sc.id, 'approved')}
                    >
                      Approve Change
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => updateScopeStatus(sc.id, 'rejected')}
                    >
                      Reject Change
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {activeTab === 'brief' ? (
          <Card>
            <CardHeader className="border-b border-beige">
              <CardTitle className="text-base">
                Living Project Brief — Meridian Portal
              </CardTitle>
              <CardDescription>
                Reflects live demo review state ({confirmedCount} confirmed requirements,{' '}
                {pendingScopeCount} pending scope changes).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-5 text-sm">
              <div>
                <p className="font-mono text-xs font-bold uppercase text-muted">
                  Confirmed Phase 1 Requirements
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-charcoal">
                  {requirements
                    .filter((r) => r.status === 'confirmed')
                    .map((r) => (
                      <li key={r.id}>
                        <strong>{r.code}:</strong> {r.title}
                      </li>
                    ))}
                </ul>
              </div>
              <div>
                <p className="font-mono text-xs font-bold uppercase text-muted">
                  Open Client Clarifications
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-charcoal">
                  {requirements
                    .filter((r) => r.status === 'unclear')
                    .map((r) => (
                      <li key={r.id}>
                        <strong>{r.code}:</strong> {r.title}
                      </li>
                    ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </main>
    </div>
  );
}
