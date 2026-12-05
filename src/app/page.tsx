"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Database,
  FileCheck2,
  Languages,
  Palette,
  Play,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Aurora } from "@/components/react-bits/aurora";
import { BlurText } from "@/components/react-bits/blur-text";
import { GradientText } from "@/components/react-bits/gradient-text";
import { ShinyText } from "@/components/react-bits/shiny-text";
import { SpotlightCard } from "@/components/react-bits/spotlight-card";
import { TiltCard } from "@/components/react-bits/tilt-card";
import { CountUp } from "@/components/react-bits/count-up";
import { HeroStage } from "@/components/sport/hero-stage";
import { ScrollReveal } from "@/components/sport/page-transition";
import { DemoMatchRunner } from "@/components/demo/demo-match-fab";

export default function LandingPage() {
  const { t } = useI18n();
  const prefersReduced = useReducedMotion();
  const [demoOpen, setDemoOpen] = useState(false);
  const [stats, setStats] = useState({
    matchesProcessed: 3,
    complianceCatches: 2,
  });

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/dashboard", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (json?.kpis) {
          setStats({
            matchesProcessed: json.kpis.matchesProcessed ?? 3,
            complianceCatches: json.kpis.complianceCatches ?? 2,
          });
        }
      } catch {
        // Keep seeded counts
      }
    };
    void load();
  }, []);

  const agents = [
    {
      icon: <Database className="h-5 w-5 text-[var(--primary)]" />,
      step: "01",
      pos: "POS 1 • DATA",
      name: t.landing.agents.researcher.name,
      desc: t.landing.agents.researcher.desc,
    },
    {
      icon: <Languages className="h-5 w-5 text-[var(--accent)]" />,
      step: "02",
      pos: "POS 2 • COPY",
      name: t.landing.agents.writer.name,
      desc: t.landing.agents.writer.desc,
    },
    {
      icon: <ShieldCheck className="h-5 w-5 text-[var(--primary)]" />,
      step: "03",
      pos: "POS 3 • RAG",
      name: t.landing.agents.compliance.name,
      desc: t.landing.agents.compliance.desc,
    },
    {
      icon: <Palette className="h-5 w-5 text-[var(--highlight)]" />,
      step: "04",
      pos: "POS 4 • VISUAL",
      name: t.landing.agents.designer.name,
      desc: t.landing.agents.designer.desc,
    },
  ];

  const guardrails = [
    {
      icon: <UserCheck className="h-5 w-5 text-[var(--primary)]" />,
      code: "RULE 01 • VAR GATE",
      title: t.landing.guardrails.g1Title,
      desc: t.landing.guardrails.g1Desc,
    },
    {
      icon: <FileCheck2 className="h-5 w-5 text-[var(--accent)]" />,
      code: "RULE 02 • FACT LEDGER",
      title: t.landing.guardrails.g2Title,
      desc: t.landing.guardrails.g2Desc,
    },
    {
      icon: <Bot className="h-5 w-5 text-[var(--warning)]" />,
      code: "RULE 03 • IP & AI LABEL",
      title: t.landing.guardrails.g3Title,
      desc: t.landing.guardrails.g3Desc,
    },
  ];

  return (
    <div className="space-y-16">
      {/* Broadcast Hero with Circular Mascot Stage */}
      <section className="angled-hero relative overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface)] px-6 py-12 sm:px-12 sm:py-16 emerald-glow">
        <Aurora />
        <div
          aria-hidden="true"
          className="pitch-grid-bg pointer-events-none absolute inset-0 opacity-35"
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left Copy */}
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)]/85 px-4 py-1.5 text-xs backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-[var(--danger)] animate-pulse" />
              <ShinyText text={t.landing.badge} />
            </div>

            <h1 className="font-display text-4xl uppercase leading-[0.98] tracking-tight text-[var(--text)] sm:text-6xl">
              <BlurText text={t.landing.heroLead} />{" "}
              <GradientText
                text={t.landing.heroHighlight}
                className="font-display"
              />
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
              {t.landing.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button asChild size="lg" className="rounded-full px-7">
                <Link href="/dashboard">
                  <span>{t.common.openDashboard}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => setDemoOpen(true)}
                className="rounded-full px-7"
              >
                <Play className="h-4 w-4 text-[var(--warning)]" />
                <span>{t.common.runDemoMatch}</span>
              </Button>
            </div>
          </div>

          {/* Right Circular Glowing Stage + Mascot + Orbiting Icons */}
          <div className="flex justify-center lg:col-span-5">
            <HeroStage />
          </div>
        </div>
      </section>

      {/* Today's Match Day — Two Stage Cards */}
      <ScrollReveal>
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl uppercase tracking-tight text-[var(--text)]">
                {t.landing.todayTitle}
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {t.landing.todaySubtitle}
              </p>
            </div>
            <div className="diagonal-divider max-w-xs" aria-hidden="true" />
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Stage A */}
            <div className="relative overflow-hidden rounded-[22px] border border-[var(--primary)]/35 bg-gradient-to-br from-[color-mix(in_srgb,var(--primary)_12%,var(--surface))] to-[var(--surface)] p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <Badge variant="default" className="font-mono">
                    {t.landing.stageA.tag}
                  </Badge>
                  <h3 className="font-display text-2xl uppercase text-[var(--text)]">
                    {t.landing.stageA.title}
                  </h3>
                  <p className="max-w-md text-sm leading-relaxed text-[var(--muted)]">
                    {t.landing.stageA.desc}
                  </p>
                </div>
                <div className="rounded-[16px] border border-[var(--primary)]/30 bg-[var(--bg)]/85 px-4 py-3 text-end">
                  <div className="font-display text-4xl tabular-nums text-[var(--primary)]">
                    <CountUp to={stats.matchesProcessed} />
                  </div>
                  <div className="text-[11px] font-medium text-[var(--muted)]">
                    {t.landing.stageA.metricLabel}
                  </div>
                </div>
              </div>
            </div>

            {/* Stage B */}
            <div className="relative overflow-hidden rounded-[22px] border border-[var(--accent)]/35 bg-gradient-to-br from-[color-mix(in_srgb,var(--accent)_12%,var(--surface))] to-[var(--surface)] p-6 sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                  <Badge variant="warning" className="font-mono">
                    {t.landing.stageB.tag}
                  </Badge>
                  <h3 className="font-display text-2xl uppercase text-[var(--text)]">
                    {t.landing.stageB.title}
                  </h3>
                  <p className="max-w-md text-sm leading-relaxed text-[var(--muted)]">
                    {t.landing.stageB.desc}
                  </p>
                </div>
                <div className="rounded-[16px] border border-[var(--warning)]/35 bg-[var(--bg)]/85 px-4 py-3 text-end">
                  <div className="font-display text-4xl tabular-nums text-[var(--warning)]">
                    <CountUp to={stats.complianceCatches} />
                  </div>
                  <div className="text-[11px] font-medium text-[var(--muted)]">
                    {t.landing.stageB.metricLabel}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </ScrollReveal>

      {/* Starting Lineup — 4 Agents with Connectors + TiltCard */}
      <ScrollReveal delay={0.05}>
        <section className="space-y-5">
          <div>
            <h2 className="font-display text-3xl uppercase tracking-tight text-[var(--text)]">
              {t.landing.pipelineTitle}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {t.landing.pipelineSubtitle}
            </p>
          </div>

          <div className="relative grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {agents.map((agent, idx) => (
              <motion.div
                key={agent.step}
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: idx * 0.07 }}
                className="relative flex"
              >
                <TiltCard className="card-surface flex w-full flex-col justify-between gap-4 p-5 hover:border-[var(--primary)] hover:shadow-lg">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[color-mix(in_srgb,var(--primary)_14%,transparent)]">
                        {agent.icon}
                      </div>
                      <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[var(--muted)]">
                        {agent.pos}
                      </span>
                    </div>
                    <h3 className="font-display text-xl uppercase tracking-wide text-[var(--text)]">
                      {agent.name}
                    </h3>
                    <p className="text-sm leading-relaxed text-[var(--muted)]">
                      {agent.desc}
                    </p>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--highlight)]"
                      style={{ width: `${(idx + 1) * 25}%` }}
                    />
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Three Referee Rules */}
      <ScrollReveal delay={0.08}>
        <section className="space-y-5">
          <div>
            <h2 className="font-display text-3xl uppercase tracking-tight text-[var(--text)]">
              {t.landing.guardrailsTitle}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {t.landing.guardrailsSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {guardrails.map((g) => (
              <SpotlightCard key={g.code} className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[color-mix(in_srgb,var(--primary)_14%,transparent)]">
                    {g.icon}
                  </div>
                  <span className="font-mono text-[11px] font-bold text-[var(--primary)]">
                    {g.code}
                  </span>
                </div>
                <h3 className="font-display text-xl uppercase tracking-wide text-[var(--text)]">
                  {g.title}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--muted)]">
                  {g.desc}
                </p>
              </SpotlightCard>
            ))}
          </div>
        </section>
      </ScrollReveal>

      <DemoMatchRunner open={demoOpen} onOpenChange={setDemoOpen} />
    </div>
  );
}
