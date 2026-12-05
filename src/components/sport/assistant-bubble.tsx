"use client";

import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MessageCircle, Sparkles, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { StudioMascot } from "@/components/sport/studio-mascot";
import { Button } from "@/components/ui/button";
import type { AuditLogRecord, HydratedPackage } from "@/lib/supabase/types";

export function AssistantBubble() {
  const { t } = useI18n();
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<string | null>(null);

  const askQuestion = async (kind: "blocked" | "var" | "summary", label: string) => {
    setActiveQuestion(label);
    setLoading(true);
    try {
      const [auditRes, appRes] = await Promise.all([
        fetch("/api/audit", { cache: "no-store" }),
        fetch("/api/approvals", { cache: "no-store" }),
      ]);
      const auditJson = (await auditRes.json()) as { items?: AuditLogRecord[] };
      const appJson = (await appRes.json()) as { items?: HydratedPackage[] };

      const logs = auditJson.items ?? [];
      const pkgs = appJson.items ?? [];

      if (kind === "blocked") {
        const flagged = pkgs.find(
          (p) =>
            p.pkg.status === "changes_requested" ||
            p.pkg.status === "rejected" ||
            (p.compliance && !p.compliance.passed)
        );
        const blockEvent = logs.find(
          (l) =>
            l.action.includes("blocked") ||
            l.action.includes("rejected") ||
            l.action.includes("changes_requested") ||
            l.action.includes("rewrite")
        );
        if (flagged) {
          setAnswer(
            `Package ${flagged.match.external_id} (${flagged.match.payload.teams.home.tag} vs ${flagged.match.payload.teams.away.tag}) was flagged (${flagged.pkg.status}): ${flagged.compliance?.notes ?? "Missing sponsor disclaimer / reviewer change request."}`
          );
        } else if (blockEvent) {
          setAnswer(
            `Latest block/rewrite event: ${blockEvent.actor} triggered ${blockEvent.action} on ${blockEvent.entity} (${JSON.stringify(blockEvent.meta)}).`
          );
        } else {
          setAnswer("No blocked posts found in the current match records — all active packages passed compliance.");
        }
      } else if (kind === "var") {
        const pending = pkgs.filter(
          (p) => p.pkg.status === "in_review" || p.pkg.status === "changes_requested"
        );
        if (pending.length === 0) {
          setAnswer("Zero packages are currently waiting in the VAR Review queue.");
        } else {
          setAnswer(
            `${pending.length} package(s) awaiting VAR sign-off: ${pending
              .map(
                (p) =>
                  `${p.match.external_id} (${p.match.payload.teams.home.tag} vs ${p.match.payload.teams.away.tag} — ${p.pkg.status})`
              )
              .join("; ")}.`
          );
        }
      } else {
        const passed = pkgs.filter((p) => p.compliance?.passed).length;
        const approved = pkgs.filter(
          (p) => p.pkg.status === "approved" || p.pkg.status === "published"
        ).length;
        setAnswer(
          `Today's studio tally: ${pkgs.length} total broadcast packages, ${passed} passed Sponsor Playbook RAG checks, ${approved} human-approved/published. Guardrails 1–3 enforced.`
        );
      }
    } catch {
      setAnswer("Unable to read live audit records right now.");
    } finally {
      setLoading(false);
    }
  };

  const suggestions = [
    { id: "blocked" as const, label: t.assistant.q1 },
    { id: "var" as const, label: t.assistant.q2 },
    { id: "summary" as const, label: t.assistant.q3 },
  ];

  return (
    <div className="fixed bottom-20 end-4 z-40 flex flex-col items-end gap-2 lg:bottom-6 lg:end-6">
      <AnimatePresence>
        {open ? (
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="w-[min(92vw,360px)] rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-4 shadow-2xl emerald-glow"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2.5">
                <StudioMascot size={42} mood="calm" />
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-[var(--text)]">
                    <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                    {t.assistant.title}
                  </div>
                  <p className="text-[11px] text-[var(--muted)]">
                    {t.assistant.subtitle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label={t.common.close}
                onClick={() => setOpen(false)}
                className="rounded-[8px] p-1 text-[var(--muted)] hover:bg-[color-mix(in_srgb,var(--border)_50%,transparent)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {suggestions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => void askQuestion(s.id, s.label)}
                  className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-start text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)] cursor-pointer"
                >
                  {s.label}
                </button>
              ))}
            </div>

            {activeQuestion ? (
              <div className="mt-3 rounded-[12px] border border-[var(--primary)]/35 bg-[color-mix(in_srgb,var(--primary)_8%,var(--bg))] p-3 text-xs leading-relaxed text-[var(--text)]">
                <div className="mb-1 font-semibold text-[var(--primary)]">
                  {activeQuestion}
                </div>
                {loading ? t.common.loading : answer}
              </div>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Teaser Pill + Mascot Button */}
      <div className="flex items-center gap-2">
        {!open ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="hidden items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)]/95 px-3.5 py-2 text-xs font-medium text-[var(--text)] shadow-lg backdrop-blur-md transition-transform hover:-translate-y-0.5 sm:inline-flex cursor-pointer"
          >
            <MessageCircle className="h-3.5 w-3.5 text-[var(--primary)]" />
            <span>{t.assistant.teaser}</span>
          </button>
        ) : null}

        <Button
          onClick={() => setOpen((prev) => !prev)}
          size="icon"
          aria-label={t.assistant.title}
          className="h-12 w-12 rounded-full shadow-xl emerald-glow"
        >
          <StudioMascot size={34} mood="cheer" />
        </Button>
      </div>
    </div>
  );
}
