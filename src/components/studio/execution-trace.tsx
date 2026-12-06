"use client";

import { useState } from "react";
import { RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatusMark, type StatusMarkStatus } from "@/components/react-bits/status-mark";
import { ThoughtLine } from "@/components/react-bits/thought-line";
import { CallChip, type CallChipStatus } from "@/components/react-bits/call-chip";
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

const STATUS_TEXT_COLOR: Record<TraceStatus, string> = {
  pending: "text-[var(--text-3)]",
  running: "text-[var(--primary)]",
  done: "text-[var(--success-text)]",
  blocked: "text-[var(--danger-text)]",
  failed: "text-[var(--danger-text)]",
};

function toMarkStatus(status: TraceStatus): StatusMarkStatus {
  if (status === "blocked") return "cancelled";
  return status;
}

function toChipStatus(status: TraceStatus): CallChipStatus {
  if (status === "blocked" || status === "failed") return "error";
  if (status === "running") return "running";
  if (status === "done") return "done";
  return "idle";
}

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

  const headerStatus: StatusMarkStatus = isRunning
    ? "running"
    : hasBlocking
      ? "failed"
      : steps.length > 0
        ? "done"
        : "pending";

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
      <ThoughtLine
        title={title}
        count={steps.length}
        working={isRunning}
        status={headerStatus}
        elapsedMs={totalMs}
        open={open}
        onToggle={() => setOpen((prev) => !prev)}
        rightSlot={
          <span
            className={cn(
              "rounded-[4px] border border-[var(--border)] px-1.5 py-0.5 text-[11px] font-medium",
              mode === "live"
                ? "text-[var(--success-text)]"
                : "text-[var(--text-2)]",
            )}
          >
            {modeLabel}
          </span>
        }
      />

      {open ? (
        <div className="border-t border-[var(--border)]">
          {steps.length === 0 ? (
            <p className="px-3.5 py-2.5 text-xs text-[var(--text-3)]">{emptyText}</p>
          ) : (
            <ol className="divide-y divide-[var(--border)]">
              {steps.map((step, index) => {
                const isExpanded = Boolean(expandedSteps[step.id]);
                const hasEvidence =
                  step.evidence && Object.keys(step.evidence).length > 0;
                return (
                  <li key={step.id} className="px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="font-mono text-[11px] text-[var(--text-3)] tabular-nums">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <StatusMark status={toMarkStatus(step.status)} size={14} />
                        <span className="text-xs font-medium text-[var(--text)]">
                          {step.title}
                        </span>
                        <CallChip
                          name={step.layer}
                          status={toChipStatus(step.status)}
                          durationMs={step.durationMs}
                        />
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
                        {hasEvidence ? (
                          <button
                            type="button"
                            onClick={() => toggleEvidence(step.id)}
                            className="cursor-pointer rounded-[4px] border border-[var(--border)] px-1.5 py-0.5 text-[var(--text-2)] hover:bg-[var(--hover)] hover:text-[var(--text)]"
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
                        className="mt-2 max-h-56 overflow-auto rounded-[4px] border border-[var(--border)] bg-[var(--canvas)] p-2.5 text-left font-mono text-[11px] leading-relaxed text-[var(--text-2)]"
                      >
                        {JSON.stringify(step.evidence, null, 2)}
                      </pre>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          )}

          {onRetry && hasBlocking ? (
            <div className="flex justify-end border-t border-[var(--border)] px-3.5 py-2">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--panel)] px-2.5 py-1 text-xs font-medium text-[var(--text)] hover:bg-[var(--hover)]"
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
