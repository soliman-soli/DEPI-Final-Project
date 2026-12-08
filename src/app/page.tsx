"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Library,
  Lock,
  Palette,
  PenTool,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function LandingPage() {
  const { t } = useI18n();

  const stages = [
    { icon: Search, title: t.landing.agents.researcher.name, desc: t.landing.agents.researcher.desc },
    { icon: PenTool, title: t.landing.agents.writer.name, desc: t.landing.agents.writer.desc },
    { icon: ShieldCheck, title: t.landing.agents.compliance.name, desc: t.landing.agents.compliance.desc },
    { icon: Palette, title: t.landing.agents.designer.name, desc: t.landing.agents.designer.desc },
  ];

  const guardrails = [
    { icon: Lock, title: t.landing.guardrails.g1Title, desc: t.landing.guardrails.g1Desc },
    { icon: CheckCircle2, title: t.landing.guardrails.g2Title, desc: t.landing.guardrails.g2Desc },
    { icon: Sparkles, title: t.landing.guardrails.g3Title, desc: t.landing.guardrails.g3Desc },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:px-6 lg:py-16">
      {/* Hero */}
      <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <Badge variant="accent">Match-Day Studio · Football</Badge>
          <h1 className="text-3xl font-semibold tracking-tight text-[var(--text)] sm:text-4xl">
            {t.landing.heroTitle}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-2)] sm:text-base">
            {t.landing.heroSubtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link href="/dashboard">
              <Button size="lg">
                <span>{t.common.openDashboard}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/library">
              <Button size="lg" variant="secondary">
                <Library className="h-4 w-4" />
                <span>{t.nav.library}</span>
              </Button>
            </Link>
            <Link href="/schedule">
              <Button size="lg" variant="ghost">
                <CalendarClock className="h-4 w-4" />
                <span>{t.nav.schedule}</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Flat Preview Panel */}
        <Card className="lg:col-span-5">
          <CardHeader className="border-b border-[var(--border)]">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm">{t.landing.preview.checklistTitle}</CardTitle>
              <Badge variant="success" dotColor="success">
                {t.landing.preview.statusPassed}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 p-5 text-xs text-[var(--text-2)]">
            <div className="rounded-md border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 font-mono text-[11px] text-[var(--accent)]">
              {t.landing.preview.badgeSummary}
            </div>
            <ul className="space-y-2.5">
              {[t.landing.preview.rule1, t.landing.preview.rule2, t.landing.preview.rule3].map((rule) => (
                <li key={rule} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success-text)]" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>

      {/* How It Works */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-[var(--text)]">{t.landing.howItWorks}</h2>
          <p className="text-sm text-[var(--text-2)]">{t.landing.howItWorksSub}</p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stages.map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.title}>
                <CardContent className="space-y-2.5 p-5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--elevated)] text-[var(--accent)]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text)]">{s.title}</h3>
                  <p className="text-xs leading-relaxed text-[var(--text-2)]">{s.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Guardrails */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-[var(--text)]">{t.landing.guardrailsTitle}</h2>
          <p className="text-sm text-[var(--text-2)]">{t.landing.guardrailsSub}</p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {guardrails.map((g) => {
            const Icon = g.icon;
            return (
              <Card key={g.title}>
                <CardContent className="space-y-2.5 p-5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--elevated)] text-[var(--accent)]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text)]">{g.title}</h3>
                  <p className="text-xs leading-relaxed text-[var(--text-2)]">{g.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-[var(--border)] pt-6 text-center text-xs text-[var(--text-3)]">
        {t.landing.footerNote}
      </footer>
    </div>
  );
}
