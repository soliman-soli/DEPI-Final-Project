"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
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
import { Aurora } from "@/components/react-bits/aurora";
import { BlurText } from "@/components/react-bits/blur-text";
import { ShinyText } from "@/components/react-bits/shiny-text";
import { SpotlightCard } from "@/components/react-bits/spotlight-card";
import { DemoMatchRunner } from "@/components/demo/demo-match-fab";

export default function LandingPage() {
  const { t } = useI18n();
  const [demoOpen, setDemoOpen] = useState(false);

  const agents = [
    {
      icon: <Database className="h-5 w-5 text-[var(--primary)]" />,
      step: "01",
      name: t.landing.agents.researcher.name,
      desc: t.landing.agents.researcher.desc,
    },
    {
      icon: <Languages className="h-5 w-5 text-[var(--accent)]" />,
      step: "02",
      name: t.landing.agents.writer.name,
      desc: t.landing.agents.writer.desc,
    },
    {
      icon: <ShieldCheck className="h-5 w-5 text-[var(--primary)]" />,
      step: "03",
      name: t.landing.agents.compliance.name,
      desc: t.landing.agents.compliance.desc,
    },
    {
      icon: <Palette className="h-5 w-5 text-[var(--highlight)]" />,
      step: "04",
      name: t.landing.agents.designer.name,
      desc: t.landing.agents.designer.desc,
    },
  ];

  const guardrails = [
    {
      icon: <UserCheck className="h-5 w-5 text-[var(--primary)]" />,
      code: "GUARDRAIL 01",
      title: t.landing.guardrails.g1Title,
      desc: t.landing.guardrails.g1Desc,
    },
    {
      icon: <FileCheck2 className="h-5 w-5 text-[var(--accent)]" />,
      code: "GUARDRAIL 02",
      title: t.landing.guardrails.g2Title,
      desc: t.landing.guardrails.g2Desc,
    },
    {
      icon: <Bot className="h-5 w-5 text-[var(--highlight)]" />,
      code: "GUARDRAIL 03",
      title: t.landing.guardrails.g3Title,
      desc: t.landing.guardrails.g3Desc,
    },
  ];

  return (
    <div className="space-y-14">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-6 py-14 sm:px-12 sm:py-20 emerald-glow">
        <Aurora />
        <div className="relative z-10 mx-auto max-w-4xl space-y-6 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)]/80 px-4 py-1.5 text-xs backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-[var(--primary)]" />
            <ShinyText text={t.landing.badge} />
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-[var(--text)] sm:text-5xl sm:leading-tight">
            <BlurText text={t.landing.heroTitle} />
          </h1>

          <p className="mx-auto max-w-2xl text-base leading-relaxed text-[var(--muted)] sm:text-lg">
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
              variant="outline"
              onClick={() => setDemoOpen(true)}
            >
              <Play className="h-4 w-4 text-[var(--primary)]" />
              <span>{t.common.runDemoMatch}</span>
            </Button>
          </div>
        </div>
      </section>

      {/* 4-Agent Animated Pipeline */}
      <section className="space-y-5">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            {t.landing.pipelineTitle}
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {t.landing.pipelineSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {agents.map((agent, idx) => (
            <motion.div
              key={agent.step}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.08 }}
              className="card-surface flex flex-col justify-between gap-4 p-5 transition-colors hover:border-[var(--primary)]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[color-mix(in_srgb,var(--primary)_12%,transparent)]">
                    {agent.icon}
                  </div>
                  <span className="font-mono text-xs text-[var(--muted)]">
                    AGENT {agent.step}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-[var(--text)]">
                  {agent.name}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--muted)]">
                  {agent.desc}
                </p>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--border)]">
                <div
                  className="h-full rounded-full bg-[var(--primary)]"
                  style={{ width: `${(idx + 1) * 25}%` }}
                />
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 3 Ethics Guardrails */}
      <section className="space-y-5">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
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
                <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[color-mix(in_srgb,var(--primary)_14%,transparent)]">
                  {g.icon}
                </div>
                <span className="font-mono text-xs text-[var(--primary)]">
                  {g.code}
                </span>
              </div>
              <h3 className="text-lg font-semibold text-[var(--text)]">
                {g.title}
              </h3>
              <p className="text-sm leading-relaxed text-[var(--muted)]">
                {g.desc}
              </p>
            </SpotlightCard>
          ))}
        </div>
      </section>

      <DemoMatchRunner open={demoOpen} onOpenChange={setDemoOpen} />
    </div>
  );
}
