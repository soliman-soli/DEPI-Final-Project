"use client";

import { useState } from "react";

import { RotateCw } from "lucide-react";

import { cn } from "@/lib/utils";

import {
  StatusMark,
  type StatusMarkStatus,
} from "@/components/react-bits/status-mark";

import {
  ThoughtLine,
} from "@/components/react-bits/thought-line";

import {
  CallChip,
  type CallChipStatus,
} from "@/components/react-bits/call-chip";

import {
  TacticalNetwork,
} from "@/components/studio/tactical-network/tactical-network";

import type {
  ExecutionTraceStep,
  TraceStatus,
} from "@/lib/trace/types";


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

    statusMap?: Partial<
      Record<TraceStatus, string>
    >;
  };

  className?: string;
}


const DEFAULT_STATUS_LABELS: Record<
  TraceStatus,
  string
> = {
  pending: "Pending",
  running: "Running",
  done: "Done",
  blocked: "Blocked",
  failed: "Failed",
};


const STATUS_TEXT_COLOR: Record<
  TraceStatus,
  string
> = {
  pending: "text-[var(--text-3)]",
  running: "text-[var(--info-text)]",
  done: "text-[var(--success-text)]",
  blocked: "text-[var(--danger-text)]",
  failed: "text-[var(--danger-text)]",
};


function toMarkStatus(
  status: TraceStatus
): StatusMarkStatus {
  if (status === "blocked") {
    return "cancelled";
  }

  return status;
}


function toChipStatus(
  status: TraceStatus
): CallChipStatus {
  if (
    status === "blocked" ||
    status === "failed"
  ) {
    return "error";
  }

  if (status === "running") {
    return "running";
  }

  if (status === "done") {
    return "done";
  }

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
  const [open, setOpen] =
    useState(defaultOpen);

  const [expandedSteps, setExpandedSteps] =
    useState<Record<string, boolean>>({});


  const totalMs = steps.reduce(
    (sum, step) =>
      sum + (step.durationMs || 0),
    0
  );

  const hasBlocking = steps.some(
    (step) =>
      step.status === "blocked" ||
      step.status === "failed"
  );

  const isRunning = steps.some(
    (step) => step.status === "running"
  );

  const allDone =
    steps.length > 0 &&
    steps.every(
      (step) => step.status === "done"
    );


  const headerStatus: StatusMarkStatus =
    isRunning
      ? "running"
      : hasBlocking
        ? "failed"
        : allDone
          ? "done"
          : "pending";


  const statusLabels = {
    ...DEFAULT_STATUS_LABELS,
    ...(labels?.statusMap ?? {}),
  };


  const modeLabel =
    mode === "live"
      ? labels?.liveBadge ??
        "Live n8n / Supabase"
      : labels?.demoBadge ??
        "Run locally (demo data)";


  function toggleEvidence(id: string) {
    setExpandedSteps((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }


  return (
    <div
      className={cn(
        "min-w-0 space-y-4",
        className
      )}
    >

      {/* TACTICAL FOOTBALL NETWORK */}

      <TacticalNetwork
        steps={steps}
        mode={mode}
      />


      {/* ORIGINAL EXECUTION TRACE */}

      <div className="stadium-glass-card overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--panel)]">

        <ThoughtLine
          title={title}
          count={steps.length}
          working={isRunning}
          status={headerStatus}
          elapsedMs={totalMs}
          open={open}
          onToggle={() =>
            setOpen((prev) => !prev)
          }
          rightSlot={
            <span
              className={cn(
                "rounded-md border border-[var(--border)] px-2 py-1 text-[11px] font-medium",

                mode === "live"
                  ? "text-[var(--success-text)]"
                  : "text-[var(--text-2)]"
              )}
            >
              {modeLabel}
            </span>
          }
        />


        {open && (

          <div className="border-t border-[var(--border)]">

            {steps.length === 0 ? (

              <p className="px-4 py-3 text-xs text-[var(--text-3)]">

                {emptyText}

              </p>

            ) : (

              <ol className="divide-y divide-[var(--border)]">

                {steps.map((step, index) => {
                  const isExpanded =
                    Boolean(
                      expandedSteps[step.id]
                    );

                  const hasEvidence =
                    step.evidence &&
                    Object.keys(
                      step.evidence
                    ).length > 0;

                  return (
                    <li
                      key={step.id}
                      className="px-4 py-3"
                    >

                      <div className="flex flex-wrap items-center justify-between gap-2">

                        <div className="flex min-w-0 flex-wrap items-center gap-2">

                          <span className="font-mono text-[11px] tabular-nums text-[var(--text-3)]">

                            {String(index + 1).padStart(
                              2,
                              "0"
                            )}

                          </span>

                          <StatusMark
                            status={toMarkStatus(
                              step.status
                            )}
                            size={14}
                          />

                          <span className="text-xs font-medium text-[var(--text)]">

                            {step.title}

                          </span>

                          <CallChip
                            name={step.layer}
                            status={toChipStatus(
                              step.status
                            )}
                            durationMs={
                              step.durationMs
                            }
                          />

                        </div>


                        <div className="flex items-center gap-2.5 text-[11px]">

                          <span
                            className={cn(
                              "font-medium",
                              STATUS_TEXT_COLOR[
                                step.status
                              ]
                            )}
                          >

                            {statusLabels[
                              step.status
                            ]}

                          </span>

                          {hasEvidence && (

                            <button
                              type="button"
                              aria-expanded={
                                isExpanded
                              }
                              onClick={() =>
                                toggleEvidence(
                                  step.id
                                )
                              }
                              className="cursor-pointer rounded-md border border-[var(--border)] px-2 py-1 text-[var(--text-2)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--text)]"
                            >

                              {isExpanded
                                ? `− ${labels?.evidence ?? "Evidence"}`
                                : `+ ${labels?.evidence ?? "Evidence"}`}

                            </button>

                          )}

                        </div>

                      </div>


                      {hasEvidence &&
                        isExpanded && (

                        <pre
                          dir="ltr"
                          className="mt-3 max-h-56 overflow-auto rounded-lg border border-[var(--border)] bg-[var(--canvas)] p-3 text-left font-mono text-[11px] leading-relaxed text-[var(--text-2)]"
                        >

                          {JSON.stringify(
                            step.evidence,
                            null,
                            2
                          )}

                        </pre>

                      )}

                    </li>
                  );
                })}

              </ol>

            )}


            {onRetry &&
              hasBlocking &&
              !isRunning && (

              <div className="flex justify-end border-t border-[var(--border)] px-4 py-3">

                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--panel)] px-3 py-2 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover)]"
                >

                  <RotateCw className="h-3.5 w-3.5" />

                  {retryLabel}

                </button>

              </div>

            )}

          </div>

        )}

      </div>

    </div>
  );
}