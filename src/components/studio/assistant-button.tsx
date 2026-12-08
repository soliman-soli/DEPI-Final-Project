"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { MessageSquare, Send, X } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import {
  listClientAuditLogs,
  listClientPackagesHydrated,
} from "@/lib/data/demo-persistence";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AuditLogRecord, HydratedPackage } from "@/lib/supabase/types";

export function AssistantButton() {
  const { t, dir } = useI18n();
  const busy = useRef(false);
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [lastQuery, setLastQuery] = useState<string | null>(null);

  const runQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || busy.current) return;
    busy.current = true;
    setLastQuery(trimmed);
    setLoading(true);
    try {
      let logs: AuditLogRecord[] = [];
      let pkgs: HydratedPackage[] = [];

      if (!isSupabaseBrowserConfigured()) {
        logs = listClientAuditLogs();
        pkgs = listClientPackagesHydrated();
      } else {
        const [auditRes, appRes] = await Promise.all([
          fetch("/api/audit", { cache: "no-store" }),
          fetch("/api/approvals", { cache: "no-store" }),
        ]);
        if (!auditRes.ok || !appRes.ok) throw new Error("Unable to load records");
        const auditJson = (await auditRes.json()) as { items?: AuditLogRecord[] };
        const appJson = (await appRes.json()) as { items?: HydratedPackage[] };
        logs = auditJson.items ?? [];
        pkgs = appJson.items ?? [];
      }

      const lower = trimmed.toLowerCase();

      if (
        lower.includes("block") ||
        lower.includes("حظر") ||
        lower.includes("flag")
      ) {
        const flagged = pkgs.find(
          (p) =>
            p.pkg.status === "changes_requested" ||
            p.pkg.status === "rejected" ||
            (p.compliance && !p.compliance.passed),
        );
        const blockEvent = logs.find(
          (l) =>
            l.action.includes("blocked") ||
            l.action.includes("rejected") ||
            l.action.includes("changes_requested"),
        );
        if (flagged) {
          setAnswer(
            `${flagged.match.external_id} (${flagged.pkg.status}): ${flagged.compliance?.notes ?? "No compliance explanation recorded."}`,
          );
        } else if (blockEvent) {
          setAnswer(`${blockEvent.actor} recorded ${blockEvent.action}.`);
        } else {
          setAnswer("No blocked packages in the current records.");
        }
      } else if (
        lower.includes("claim") ||
        lower.includes("unsupport") ||
        lower.includes("ادعاء")
      ) {
        const unsupported = pkgs.flatMap((p) =>
          p.claims.filter((c) => !c.verified),
        );
        if (pkgs.every((p) => p.claims.length === 0)) {
          setAnswer("No claims recorded yet.");
        } else if (unsupported.length === 0) {
          setAnswer(
            `All ${pkgs.reduce((acc, p) => acc + p.claims.length, 0)} claims across ${pkgs.length} packages map to verified payload source paths.`,
          );
        } else {
          setAnswer(
            unsupported.map((c) => `${c.claim} (${c.source_path})`).join("; "),
          );
        }
      } else if (
        lower.includes("approv") ||
        lower.includes("who") ||
        lower.includes("اعتمد")
      ) {
        const approved = pkgs.flatMap((p) =>
          p.approvals
            .filter((a) => a.decision === "approved")
            .map(
              (a) =>
                `${p.match.external_id}: ${a.reviewer_name} (${new Date(a.decided_at).toLocaleDateString()})`,
            ),
        );
        setAnswer(
          approved.length > 0
            ? approved.join(" · ")
            : "No approved packages recorded yet.",
        );
      } else {
        const passed = pkgs.filter((p) => p.compliance?.passed).length;
        setAnswer(
          `${pkgs.length} packages tracked · ${passed} passed compliance · ${logs.length} audit log entries.`,
        );
      }
    } catch {
      setAnswer("Unable to read studio records right now.");
    } finally {
      busy.current = false;
      setLoading(false);
    }
  };

  const suggestions = [t.assistant.q1, t.assistant.q2, t.assistant.q3];

  return (
    <div className="fixed bottom-5 end-5 z-40 flex flex-col items-end gap-2">
      <AnimatePresence>
        {open ? (
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
            transition={{ duration: 0.14 }}
            dir={dir}
            className="w-[330px] max-w-[calc(100vw-2.5rem)] rounded-lg border border-[var(--border)] bg-[var(--panel)] p-4"
          >
            <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <div className="text-[13px] font-semibold text-[var(--text)]">
                  {t.assistant.title}
                </div>
                <div className="text-[12px] text-[var(--text-3)]">
                  {t.assistant.subtitle}
                  <div className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-[var(--accent)]">
                    Record lookup · Rule-based
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t.common.close}
                onClick={() => setOpen(false)}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="mt-3 space-y-1.5">
              {suggestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => void runQuery(q)}
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-start text-[12px] font-medium text-[var(--text-2)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--text)] cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            {lastQuery ? (
              <div role="status" className="mt-3 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3 text-[12px] leading-relaxed text-[var(--text)]">
                <div className="mb-1 font-medium text-[var(--accent)]">
                  {lastQuery}
                </div>
                <div className="text-[var(--text-2)]">
                  {loading ? t.common.loading : answer}
                </div>
              </div>
            ) : null}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runQuery(input);
                setInput("");
              }}
              className="mt-3 flex gap-1.5"
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.assistant.inputPlaceholder}
              />
              <Button
                type="submit"
                size="icon"
                aria-label={t.assistant.ask}
                disabled={loading || !input.trim()}
              >
                <Send className="h-3.5 w-3.5" />
              </Button>
            </form>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <Button
        variant="secondary"
        size="icon"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t.assistant.title}
        title={t.assistant.title}
        aria-expanded={open}
        className="h-10 w-10 rounded-full border border-[var(--border-strong)] bg-[var(--panel)]"
      >
        <MessageSquare className="h-4 w-4 text-[var(--accent)]" />
      </Button>
    </div>
  );
}
