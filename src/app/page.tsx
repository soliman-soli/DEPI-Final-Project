"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check, Play, ShieldCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { SEED_MATCHES, SEED_PACKAGES } from "@/lib/data/seed-data";
import { triggerDemoModal } from "@/components/layout/portal-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BlurText } from "@/components/react-bits/blur-text";
import { SpotlightCard } from "@/components/react-bits/spotlight-card";
import { Scoreboard } from "@/components/studio/scoreboard";

const WORKFLOW_SUMMARY = [
  {
    name: "Studio Pipeline",
    summary:
      "Match-end webhook & Content Calendar trigger -> Researcher -> EN/AR-EG Writer -> Compliance RAG -> Validator (max 2 rewrites) -> Designer Brief -> Slack.",
  },
  {
    name: "Slack Interactions",
    summary:
      "Approve, Request Changes, and Reject actions record the reviewer's real name and re-run drafts on feedback.",
  },
  {
    name: "Scheduled Jobs and Guardrail Tests",
    summary:
      "Hourly publisher for human-approved packages, Mondays 08:00 Sponsor Deliverables Proof PDF, and Guardrails page webhook.",
  },
  {
    name: "Slack Media Desk Agent",
    summary:
      "Thread-based assistant with match, sponsor, playbook, and validator tools plus inline approval buttons.",
  },
  {
    name: "Playbook Ingestion",
    summary:
      "Upload PDF -> extract text -> chunk -> embed -> store in pgvector for Compliance Editor retrieval.",
  },
];

export default function LandingPage() {
  const { t } = useI18n();
  const previewMatch = SEED_MATCHES[1];
  const previewPkg = SEED_PACKAGES[1];

  const steps = [
    { num: "01", title: t.landing.agents.researcher.name, desc: t.landing.agents.researcher.desc },
    { num: "02", title: t.landing.agents.writer.name, desc: t.landing.agents.writer.desc },
    { num: "03", title: t.landing.agents.compliance.name, desc: t.landing.agents.compliance.desc },
    { num: "04", title: t.landing.agents.designer.name, desc: t.landing.agents.designer.desc },
  ];

  const guardrails = [
    { title: t.landing.guardrails.g1Title, desc: t.landing.guardrails.g1Desc },
    { title: t.landing.guardrails.g2Title, desc: t.landing.guardrails.g2Desc },
    { title: t.landing.guardrails.g3Title, desc: t.landing.guardrails.g3Desc },
  ];

  return (
    <div className="relative">
      {/* Subtle Violet + Cyan Hero Glow & Grid */}
      <div
        aria-hidden="true"
        className="hero-glow-subtle pointer-events-none absolute inset-x-0 top-0 h-[440px]"
      />
      <div
        aria-hidden="true"
        className="hero-grid-mask pointer-events-none absolute inset-x-0 top-0 h-[380px]"
      />

      <div className="relative mx-auto max-w-6xl space-y-16 px-4 py-12 sm:px-6 sm:py-16">
        {/* Hero */}
        <section className="mx-auto max-w-3xl space-y-5 text-center">
          <h1 className="text-[40px] font-semibold leading-[1.06] tracking-[-0.03em] text-[var(--text)] sm:text-[56px]">
            <BlurText text={t.landing.heroTitle} />
          </h1>
          <p className="mx-auto max-w-2xl text-[15px] leading-relaxed text-[var(--text-2)] sm:text-base">
            {t.landing.heroSubtitle}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button asChild size="lg">
              <Link href="/dashboard">
                <span>{t.common.openDashboard}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => triggerDemoModal()}
            >
              <Play className="h-3.5 w-3.5 text-[var(--primary)]" />
              <span>{t.common.runDemoMatch}</span>
            </Button>
          </div>
        </section>

        {/* Real Product Preview Frame */}
        <section aria-label="Approval workspace preview">
          <div className="relative overflow-hidden rounded-[12px] border border-[var(--border-strong)] bg-[var(--panel)] shadow-[var(--card-shadow)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--canvas)] px-4 py-2.5 text-[12px] text-[var(--text-3)]">
              <span className="font-mono">approvals / {previewMatch.external_id}</span>
              <Badge variant="success" dotColor="success">
                93% tone · 0 banned brands
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <Scoreboard match={previewMatch} pkg={previewPkg} />
              </div>

              <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--canvas)] p-4 lg:col-span-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-medium text-[var(--text-2)]">
                      Compliance checklist
                    </span>
                    <Badge variant="success" dotColor="success">
                      Passed
                    </Badge>
                  </div>
                  <ul className="space-y-2 text-[13px] text-[var(--text-2)]">
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                      <span>Required tags present (#HyperPulsePro, @HyperPulseGear)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                      <span>All 2 statistical claims grounded to payload paths</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                      <span>AI-assisted asset disclosure attached to design brief</span>
                    </li>
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border)] pt-3">
                  <Button asChild variant="destructive" size="sm">
                    <Link href="/approvals">{t.approvals.reject}</Link>
                  </Button>
                  <Button asChild variant="secondary" size="sm">
                    <Link href="/approvals">{t.approvals.requestChanges}</Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link href="/approvals">{t.approvals.approve}</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works — 4-Step Horizontal Stepper */}
        <section id="pipeline" className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[var(--text)]">
              {t.landing.howItWorks}
            </h2>
            <p className="text-[13px] text-[var(--text-2)]">
              {t.landing.howItWorksSub}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, idx) => (
              <div
                key={step.num}
                className="card-surface relative flex flex-col gap-2 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-medium text-[var(--primary)]">
                    {step.num}
                  </span>
                  {idx < steps.length - 1 ? (
                    <span
                      aria-hidden="true"
                      className="hidden h-px flex-1 ms-3 bg-[var(--border)] lg:block"
                    />
                  ) : null}
                </div>
                <h3 className="text-[14px] font-semibold text-[var(--text)]">
                  {step.title}
                </h3>
                <p className="text-[13px] leading-relaxed text-[var(--text-2)]">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Guardrails — 3 Plain SpotlightCards */}
        <section id="guardrails" className="space-y-6">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-[var(--text)]">
              {t.landing.guardrailsTitle}
            </h2>
            <p className="text-[13px] text-[var(--text-2)]">
              {t.landing.guardrailsSub}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {guardrails.map((g) => (
              <SpotlightCard key={g.title} className="space-y-2">
                <div className="flex items-center gap-2 text-[var(--primary)]">
                  <ShieldCheck className="h-4 w-4" />
                  <h3 className="text-[14px] font-semibold text-[var(--text)]">
                    {g.title}
                  </h3>
                </div>
                <p className="text-[13px] leading-relaxed text-[var(--text-2)]">
                  {g.desc}
                </p>
              </SpotlightCard>
            ))}
          </div>
        </section>

        {/* Automation — Compact List of 5 n8n Workflows */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--text)]">
                {t.landing.automationTitle}
              </h2>
              <p className="text-[13px] text-[var(--text-2)]">
                {t.landing.automationSub}
              </p>
            </div>
            <Button asChild variant="secondary" size="sm">
              <Link href="/architecture">
                <span>{t.nav.architecture}</span>
                <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
              </Link>
            </Button>
          </div>

          <div className="divide-y divide-[var(--border)] overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--panel)]">
            {WORKFLOW_SUMMARY.map((wf, idx) => (
              <div
                key={wf.name}
                className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-6"
              >
                <div className="flex items-center gap-2.5 sm:w-64 shrink-0">
                  <span className="font-mono text-[11px] text-[var(--text-3)] tabular-nums">
                    0{idx + 1}
                  </span>
                  <span className="text-[13px] font-medium text-[var(--text)]">
                    {wf.name}
                  </span>
                </div>
                <p className="text-[13px] text-[var(--text-2)]">{wf.summary}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6 text-[12px] text-[var(--text-3)]">
          <span>{t.landing.footerNote}</span>
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="hover:text-[var(--text)]">
              {t.nav.dashboard}
            </Link>
            <Link href="/approvals" className="hover:text-[var(--text)]">
              {t.nav.approvals}
            </Link>
            <Link href="/guardrails" className="hover:text-[var(--text)]">
              {t.nav.guardrails}
            </Link>
            <Link href="/architecture" className="hover:text-[var(--text)]">
              {t.nav.architecture}
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
