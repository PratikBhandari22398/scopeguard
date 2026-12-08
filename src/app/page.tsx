import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  GitBranch,
  GitCompare,
  Lock,
  MessageSquareQuote,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ScopeGuardLogo } from '@/components/shared/scope-guard-logo';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { APP_CONFIG } from '@/config/app.config';
import { cn } from '@/lib/utils/cn';

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-canvas bg-dot-grid text-charcoal">
      {/* Top Editorial Navigation */}
      <header className="sticky top-0 z-30 border-b-2 border-charcoal bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="shrink-0">
            <ScopeGuardLogo subtitle="Project Memory" />
          </Link>

          <nav
            aria-label="Homepage sections"
            className="hidden items-center gap-6 text-sm font-semibold text-graphite md:flex"
          >
            <a
              href="#problem"
              className="underline-offset-4 transition-colors hover:text-deep-purple hover:underline"
            >
              The Problem
            </a>
            <a
              href="#how-it-works"
              className="underline-offset-4 transition-colors hover:text-deep-purple hover:underline"
            >
              How It Works
            </a>
            <a
              href="#intelligence"
              className="underline-offset-4 transition-colors hover:text-deep-purple hover:underline"
            >
              Intelligence
            </a>
            <a
              href="#teams"
              className="underline-offset-4 transition-colors hover:text-deep-purple hover:underline"
            >
              Teams
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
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
                'group hover-editorial-sm',
              )}
            >
              Get Started
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content">
        {/* 1. HERO SECTION */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 lg:pb-24 lg:pt-20">
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy Column */}
            <div className="space-y-7 lg:col-span-6">
              <Badge
                tone="lavender"
                className="px-3 py-1 font-mono text-xs shadow-editorial-sm"
              >
                PROJECT SCOPE INTELLIGENCE
              </Badge>

              <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-charcoal sm:text-5xl lg:text-[3.4rem]">
                Your Projects Deserve{' '}
                <span className="hover-editorial-sm mt-1 inline-block cursor-default rounded-xl border-2 border-charcoal bg-lavender px-3 py-0.5 shadow-editorial-sm">
                  Better Memory.
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-graphite sm:text-lg">
                Turn conversations into clear requirements, preserve important decisions,
                and protect your projects from scope creep.
              </p>

              <div className="flex flex-wrap items-center gap-3.5">
                <Link
                  href="/demo"
                  className={cn(
                    buttonVariants({ variant: 'default', size: 'lg' }),
                    'group hover-editorial-sm',
                  )}
                >
                  Try Live Demo
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  href="/register"
                  className={cn(
                    buttonVariants({ variant: 'secondary', size: 'lg' }),
                    'hover-editorial-sm',
                  )}
                >
                  Get Started Free
                </Link>
                <a
                  href="#how-it-works"
                  className="text-sm font-semibold text-graphite underline-offset-4 transition-colors hover:text-deep-purple hover:underline"
                >
                  How It Works
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <span className="hover-editorial-sm inline-flex cursor-default items-center gap-1.5 rounded-lg border-2 border-charcoal bg-surface px-3 py-1.5 text-xs font-bold shadow-editorial-sm">
                  <FileText className="h-3.5 w-3.5 text-deep-purple" aria-hidden="true" />
                  Meeting Intelligence
                </span>
                <span className="hover-editorial-sm inline-flex cursor-default items-center gap-1.5 rounded-lg border-2 border-charcoal bg-sage px-3 py-1.5 text-xs font-bold shadow-editorial-sm">
                  <MessageSquareQuote
                    className="h-3.5 w-3.5 text-charcoal"
                    aria-hidden="true"
                  />
                  Evidence Tracking
                </span>
                <span className="hover-editorial-sm inline-flex cursor-default items-center gap-1.5 rounded-lg border-2 border-charcoal bg-ivory px-3 py-1.5 text-xs font-bold shadow-editorial-sm">
                  <ShieldCheck className="h-3.5 w-3.5 text-charcoal" aria-hidden="true" />
                  Scope Protection
                </span>
              </div>
            </div>

            {/* Right-Side Handcrafted ScopeGuard Product Illustration */}
            <div className="lg:col-span-6">
              <div className="hover-editorial rounded-2xl border-2 border-charcoal bg-surface p-4 shadow-editorial sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-charcoal pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full border border-charcoal bg-terracotta" />
                    <span className="h-3 w-3 rounded-full border border-charcoal bg-lavender" />
                    <span className="h-3 w-3 rounded-full border border-charcoal bg-sage" />
                    <span className="ml-1 font-mono text-xs font-bold text-charcoal">
                      Meridian Portal · Baseline v1.0
                    </span>
                  </div>
                  <Badge tone="beige" className="font-mono text-[10px]">
                    ILLUSTRATIVE WORKSPACE PREVIEW
                  </Badge>
                </div>

                <div className="mt-4 space-y-3.5">
                  {/* Requirement Document Ticket */}
                  <div className="hover-editorial-tile rounded-xl border-2 border-charcoal bg-canvas p-3.5 shadow-editorial-sm hover:bg-surface">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold text-deep-purple">
                        REQ-014 · INTEGRATIONS
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone="lavender">Human Confirmed</Badge>
                        <Badge tone="sage">94% AI Confidence</Badge>
                      </div>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-charcoal">
                      Okta SAML 2.0 Single Sign-On for Enterprise Tenants
                    </p>
                    <p className="mt-1 text-xs text-graphite">
                      All enterprise workspaces must authenticate via Okta SAML 2.0 prior
                      to UAT sign-off.
                    </p>
                  </div>

                  {/* Evidence Quote + Decision Split */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="hover-editorial-tile rounded-xl border-2 border-charcoal bg-ivory p-3 hover:bg-surface">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[10px] font-bold uppercase text-muted">
                          Verbatim Evidence
                        </span>
                        <Badge tone="sage">Verified Quote</Badge>
                      </div>
                      <blockquote className="mt-2 text-xs italic leading-relaxed text-charcoal">
                        &ldquo;We cannot go live without Okta SAML SSO, and SCIM sync can
                        wait for Phase 2.&rdquo;
                      </blockquote>
                      <p className="mt-1.5 font-mono text-[10px] text-muted">
                        Maya Patel (Client VP) · 00:14:22
                      </p>
                    </div>

                    <div className="hover-editorial-tile rounded-xl border-2 border-charcoal bg-surface p-3 hover:bg-lavender/20">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[10px] font-bold uppercase text-muted">
                          Decision Log
                        </span>
                        <Badge tone="lavender">Accepted</Badge>
                      </div>
                      <p className="mt-2 text-xs font-bold text-charcoal">
                        Defer SCIM Group Sync to Phase 2
                      </p>
                      <p className="mt-1 text-[11px] text-graphite">
                        Logged with immutable review history & owner sign-off.
                      </p>
                    </div>
                  </div>

                  {/* Scope Change Alert */}
                  <div className="hover-editorial-tile rounded-xl border-2 border-charcoal bg-terracotta/15 p-3.5 hover:bg-terracotta/25">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-charcoal">
                        <AlertTriangle
                          className="h-3.5 w-3.5 text-terracotta"
                          aria-hidden="true"
                        />
                        Scope Change Alert vs Locked Baseline
                      </span>
                      <Badge tone="terracotta">Contradiction · Pending</Badge>
                    </div>
                    <p className="mt-1 text-xs text-charcoal">
                      New email requests SCIM provisioning in Phase 1 — conflicts with
                      accepted decision & baseline v1.0.
                    </p>
                  </div>

                  {/* Timeline & AI Summary Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-charcoal bg-charcoal px-3.5 py-2.5 text-xs text-surface">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Clock className="h-3.5 w-3.5 text-lavender" aria-hidden="true" />
                      AI Analysis: 12 requirements · 4 decisions · 1 conflict flagged
                    </span>
                    <span className="font-mono text-[11px] text-lavender">
                      Client Approval: Separate
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. THE PROJECT COMMUNICATION PROBLEM */}
        <section id="problem" className="border-y-2 border-charcoal bg-surface py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="space-y-4 lg:col-span-5">
                <Badge tone="terracotta">THE COMMUNICATION GAP</Badge>
                <h2 className="text-3xl font-extrabold tracking-tight text-charcoal">
                  Great teams don&apos;t lose projects in code. They lose them in
                  forgotten promises.
                </h2>
                <p className="text-sm leading-relaxed text-graphite">
                  Critical scope boundaries get buried in hour-long calls, Slack threads,
                  and informal follow-ups. When expectations drift, agencies absorb unpaid
                  work or face tense client disputes.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
                <div className="hover-editorial-sm rounded-xl border-2 border-charcoal bg-ivory p-5 shadow-editorial-sm">
                  <p className="font-mono text-xs font-bold uppercase text-terracotta">
                    Without ScopeGuard
                  </p>
                  <ul className="mt-3 space-y-2.5 text-sm text-charcoal">
                    <li>
                      &ldquo;Didn&apos;t we agree to include that on Tuesday&apos;s
                      call?&rdquo;
                    </li>
                    <li>Requirements scattered across docs, emails, and notes</li>
                    <li>No baseline to prove when a request is net-new scope</li>
                  </ul>
                </div>

                <div className="hover-editorial-sm rounded-xl border-2 border-charcoal bg-lavender/45 p-5 shadow-editorial-sm hover:bg-lavender/60">
                  <p className="font-mono text-xs font-bold uppercase text-deep-purple">
                    With ScopeGuard
                  </p>
                  <ul className="mt-3 space-y-2.5 text-sm font-medium text-charcoal">
                    <li>Every requirement anchored to a verbatim speaker quote</li>
                    <li>Decisions tracked with append-only review history</li>
                    <li>Locked baselines expose scope creep before sprint work starts</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. HOW SCOPEGUARD WORKS */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="max-w-2xl space-y-3">
            <Badge tone="lavender">WORKFLOW ARCHITECTURE</Badge>
            <h2 className="text-3xl font-extrabold tracking-tight text-charcoal">
              Four disciplined steps from raw meeting to protected delivery.
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Capture Transcript',
                desc: 'Create a meeting manually or upload .txt, .md, .vtt, .srt, .docx, or .json transcripts.',
                bg: 'bg-surface',
              },
              {
                step: '02',
                title: 'Grounded Extraction',
                desc: 'Gemini extracts requirements, deadlines, and contradictions anchored to exact quotes.',
                bg: 'bg-ivory',
              },
              {
                step: '03',
                title: 'Human Review & Log',
                desc: 'Confirm or reject requirements and promote agreements into the immutable Decision Log.',
                bg: 'bg-sage/55',
              },
              {
                step: '04',
                title: 'Guard Baseline',
                desc: 'Lock v1.0 scope baselines and compare every new request for impact and conflicts.',
                bg: 'bg-lavender/55',
              },
            ].map((item) => (
              <div
                key={item.step}
                className={cn(
                  'group hover-editorial rounded-xl border-2 border-charcoal p-5 shadow-editorial',
                  item.bg,
                )}
              >
                <span className="inline-block rounded-md border-2 border-charcoal bg-charcoal px-2.5 py-0.5 font-mono text-xs font-bold text-lavender transition-colors duration-150 group-hover:bg-lavender group-hover:text-charcoal">
                  STEP {item.step}
                </span>
                <h3 className="mt-4 text-lg font-extrabold text-charcoal">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-graphite">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 4, 5, 6. INTELLIGENCE PILLARS (Varied Editorial Layout) */}
        <section
          id="intelligence"
          className="border-y-2 border-charcoal bg-ivory/80 py-16"
        >
          <div className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
            {/* 4. Meeting-to-Scope Intelligence */}
            <div className="hover-editorial grid gap-6 rounded-2xl border-2 border-charcoal bg-surface p-6 shadow-editorial lg:grid-cols-12 lg:items-center">
              <div className="space-y-3 lg:col-span-7">
                <Badge tone="sage">MEETING-TO-SCOPE INTELLIGENCE</Badge>
                <h3 className="text-2xl font-extrabold text-charcoal">
                  Structured requirements parsed directly from speaker turns.
                </h3>
                <p className="text-sm leading-relaxed text-graphite">
                  ScopeGuard normalizes timestamps and speakers, separates explicit
                  approvals from open questions, and prevents duplicate entries when
                  topics recur across multiple calls.
                </p>
              </div>
              <div className="hover-editorial-tile rounded-xl border-2 border-charcoal bg-canvas p-4 font-mono text-xs lg:col-span-5">
                <p className="font-bold text-deep-purple">PARSED TURN · 00:08:15</p>
                <p className="mt-2 text-charcoal">
                  &ldquo;Weekly CSV exports are mandatory for Phase 1 finance
                  audits.&rdquo;
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge tone="lavender">Deliverable</Badge>
                  <Badge tone="beige">Pending Human Review</Badge>
                </div>
              </div>
            </div>

            {/* 5 & 6. Evidence/Decision + Scope Change Intelligence */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="group hover-editorial rounded-2xl border-2 border-charcoal bg-surface p-6 shadow-editorial">
                <div className="flex items-center gap-2">
                  <GitBranch
                    className="h-5 w-5 text-deep-purple transition-transform duration-150 group-hover:scale-110"
                    aria-hidden="true"
                  />
                  <Badge tone="lavender">EVIDENCE & DECISION INTELLIGENCE</Badge>
                </div>
                <h3 className="mt-4 text-xl font-extrabold text-charcoal">
                  AI confidence never equals client approval.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-graphite">
                  Every extracted requirement and decision keeps AI confidence, human
                  review, and client approval strictly separate. Decision transitions
                  write to an append-only audit ledger.
                </p>
              </div>

              <div className="group hover-editorial rounded-2xl border-2 border-charcoal bg-surface p-6 shadow-editorial">
                <div className="flex items-center gap-2">
                  <GitCompare
                    className="h-5 w-5 text-terracotta transition-transform duration-150 group-hover:scale-110"
                    aria-hidden="true"
                  />
                  <Badge tone="terracotta">SCOPE CHANGE INTELLIGENCE</Badge>
                </div>
                <h3 className="mt-4 text-xl font-extrabold text-charcoal">
                  Compare new requests against immutable baselines.
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-graphite">
                  Lock approved scope versions and inspect net-new additions, removals,
                  and contradictions with effort, timeline, cost, and dependency certainty
                  labels.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 7. TEAM COLLABORATION */}
        <section id="teams" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid gap-8 rounded-2xl border-2 border-charcoal bg-surface p-6 shadow-editorial lg:grid-cols-12 lg:p-8">
            <div className="space-y-4 lg:col-span-6">
              <Badge tone="olive">MULTI-TENANT COLLABORATION</Badge>
              <h2 className="text-3xl font-extrabold tracking-tight text-charcoal">
                Built for agencies, delivery leads, and client-facing teams.
              </h2>
              <p className="text-sm leading-relaxed text-graphite">
                Isolate every client organization with PostgreSQL Row-Level Security and
                role-based permissions (`owner`, `admin`, `member`, `viewer`). Share
                living Project Briefs, Deliverables, and Action Items without exposing
                internal workspace controls.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-6">
              {[
                {
                  icon: Lock,
                  title: 'Locked Baselines',
                  text: 'Only admins/leads can lock baselines & approve scope.',
                },
                {
                  icon: Users,
                  title: 'Role Permissions',
                  text: 'Viewers stay strictly read-only across APIs & UI.',
                },
                {
                  icon: CheckCircle2,
                  title: 'Deliverables & AC',
                  text: 'Track acceptance criteria & verified progress.',
                },
                {
                  icon: FileText,
                  title: 'Living Project Brief',
                  text: 'Always-current brief & client clarifications.',
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="group hover-editorial-tile rounded-xl border-2 border-charcoal bg-canvas p-4 hover:bg-surface"
                >
                  <card.icon
                    className="h-4 w-4 text-deep-purple transition-transform duration-150 group-hover:scale-110"
                    aria-hidden="true"
                  />
                  <p className="mt-2 text-sm font-bold text-charcoal">{card.title}</p>
                  <p className="mt-1 text-xs text-graphite">{card.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8. FINAL CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="hover-editorial rounded-2xl border-2 border-charcoal bg-lavender p-8 text-center shadow-editorial sm:p-12">
            <Badge tone="charcoal" className="font-mono text-[11px]">
              READY FOR PROTECTED DELIVERY
            </Badge>
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-charcoal sm:text-4xl">
              Give your next project an unshakeable memory.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-charcoal/85 sm:text-base">
              Create your workspace, upload your first transcript, and lock a verified
              scope baseline in minutes.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/demo"
                className={cn(
                  buttonVariants({ variant: 'default', size: 'lg' }),
                  'group hover-editorial-sm',
                )}
              >
                Try Live Demo (No Account)
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: 'outline', size: 'lg' }),
                  'hover-editorial-sm',
                )}
              >
                Create Free Workspace
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 9. PROFESSIONAL FOOTER */}
      <footer className="border-t-2 border-charcoal bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-2">
            <ScopeGuardLogo subtitle="Project Memory & Scope Control" />
            <p className="text-xs font-medium text-muted">{APP_CONFIG.tagline}</p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-graphite">
            <a
              href="#problem"
              className="underline-offset-4 transition-colors hover:text-charcoal hover:underline"
            >
              The Problem
            </a>
            <a
              href="#how-it-works"
              className="underline-offset-4 transition-colors hover:text-charcoal hover:underline"
            >
              How It Works
            </a>
            <Link
              href="/login"
              className="underline-offset-4 transition-colors hover:text-charcoal hover:underline"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="underline-offset-4 transition-colors hover:text-charcoal hover:underline"
            >
              Create Workspace
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
