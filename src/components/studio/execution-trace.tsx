"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, RotateCw } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { ExecutionTraceStep, TraceStatus } from "@/lib/trace/types";

interface ExecutionTraceProps {
  title?: string;
  steps: ExecutionTraceStep[];
  mode?: "live" | "fallback";
  defaultOpen?: boolean;
  emptyText?: string;
  onRetry?: () => void;
  retryLabel?: string;
  labels?: {
    liveBadge?: string;
    demoBadge?: string;
    evidence?: string;
    totalDuration?: string;
    statusMap?: Partial<Record<TraceStatus, string>>;
  };
  className?: string;
}

const DEFAULT_STATUS_LABELS: Record<TraceStatus, string> = {
  pending: "Pending",
  running: "Running",
  done: "Done",
  blocked: "Blocked",
  failed: "Failed",
};

const DOT_COLOR: Record<TraceStatus, string> = {
  pending: "bg-[var(--text-3)]",
  running: "bg-[var(--primary)]",
  done: "bg-[var(--success)]",
  blocked: "bg-[var(--danger)]",
  failed: "bg-[var(--danger)]",
};

const STATUS_TEXT_COLOR: Record<TraceStatus, string> = {
  pending: "text-[var(--text-3)]",
  running: "text-[var(--primary)]",
  done: "text-[var(--success)]",
  blocked: "text-[var(--danger)]",
  failed: "text-[var(--danger)]",
};

export function ExecutionTrace({
  title = "Execution trace",
  steps,
  mode = "fallback",
  defaultOpen = false,
  emptyText = "No trace recorded yet.",
  onRetry,
  retryLabel = "Retry",
  labels,
  className,
}: ExecutionTraceProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>({});

  const totalMs = steps.reduce((sum, step) => sum + (step.durationMs || 0), 0);
  const hasBlocking = steps.some(
    (s) => s.status === "blocked" || s.status === "failed",
  );
  const isRunning = steps.some((s) => s.status === "running");

  const statusLabels = { ...DEFAULT_STATUS_LABELS, ...(labels?.statusMap ?? {}) };
  const modeLabel =
    mode === "live"
      ? labels?.liveBadge ?? "Live n8n / Supabase"
      : labels?.demoBadge ?? "Run locally (demo data)";

  function toggleEvidence(id: string) {
    setExpandedSteps((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div
      className={cn(
        "rounded-[6px] border border-[var(--border)] bg-[var(--panel)]",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-start text-xs hover:bg-[var(--hover)]"
        aria-expanded={open}
      >
        <div className="flex min-w-0 items-center gap-2">
          {open ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-3)]" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-3)] rtl:rotate-180" />
          )}
          <span
            className={cn(
              "h-2 w-2 shrink-0 rounded-full",
              isRunning
                ? "bg-[var(--primary)]"
                : hasBlocking
                  ? "bg-[var(--danger)]"
                  : steps.length > 0
                    ? "bg-[var(--success)]"
                    : "bg-[var(--text-3)]",
            )}
          />
          <span className="truncate font-medium text-[var(--text)]">
            {title}
          </span>
          <span className="shrink-0 font-mono text-[11px] text-[var(--text-3)]">
            ({steps.length})
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span
            className={cn(
              "rounded-[4px] border border-[var(--border)] px-1.5 py-0.5 text-[11px] font-medium",
              mode === "live"
                ? "text-[var(--success)]"
                : "text-[var(--text-2)]",
            )}
          >
            {modeLabel}
          </span>
          {steps.length > 0 ? (
            <span className="font-mono text-[11px] text-[var(--text-3)] tabular-nums">
              {totalMs} ms
            </span>
          ) : null}
        </div>
      </button>

      {open ? (
        <div className="border-t border-[var(--border)] px-3.5 py-2.5">
          {steps.length === 0 ? (
            <p className="text-xs text-[var(--text-3)]">{emptyText}</p>
          ) : (
            <ol className="space-y-2">
              {steps.map((step, index) => {
                const isExpanded = Boolean(expandedSteps[step.id]);
                const hasEvidence =
                  step.evidence && Object.keys(step.evidence).length > 0;
                return (
                  <motion.li
                    key={step.id}
                    initial={{ opacity: 0, y: 2 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.14 }}
                    className="rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] px-3 py-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="font-mono text-[11px] text-[var(--text-3)] tabular-nums">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span
                          className={cn(
                            "h-2 w-2 shrink-0 rounded-full",
                            DOT_COLOR[step.status],
                          )}
                        />
                        <span className="text-xs font-medium text-[var(--text)]">
                          {step.title}
                        </span>
                        <span className="rounded-[4px] border border-[var(--border)] bg-[var(--panel)] px-1.5 py-0.5 text-[11px] text-[var(--text-2)]">
                          {step.layer}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5 text-[11px]">
                        <span
                          className={cn(
                            "font-medium",
                            STATUS_TEXT_COLOR[step.status],
                          )}
                        >
                          {statusLabels[step.status]}
                        </span>
                        <span className="font-mono text-[var(--text-3)] tabular-nums">
                          {step.durationMs} ms
                        </span>
                        {hasEvidence ? (
                          <button
                            type="button"
                            onClick={() => toggleEvidence(step.id)}
                            className="rounded-[4px] border border-[var(--border)] px-1.5 py-0.5 text-[var(--text-2)] hover:bg-[var(--hover)] hover:text-[var(--text)]"
                          >
                            {isExpanded
                              ? `− ${labels?.evidence ?? "Evidence"}`
                              : `+ ${labels?.evidence ?? "Evidence"}`}
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {hasEvidence && isExpanded ? (
                      <pre
                        dir="ltr"
                        className="mt-2 max-h-56 overflow-auto rounded-[4px] border border-[var(--border)] bg-[var(--panel)] p-2.5 text-left font-mono text-[11px] leading-relaxed text-[var(--text-2)]"
                      >
                        {JSON.stringify(step.evidence, null, 2)}
                      </pre>
                    ) : null}
                  </motion.li>
                );
              })}
            </ol>
          )}

          {onRetry && hasBlocking ? (
            <div className="mt-2.5 flex justify-end">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1 text-xs font-medium text-[var(--text)] hover:bg-[var(--hover)]"
              >
                <RotateCw className="h-3 w-3" />
                {retryLabel}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
