import React from "react";
import { Check, CircleDot } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TimelineStep {
  id: string;
  label: string;
  meta?: string;
  status: "done" | "current" | "pending";
}

export function Timeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="space-y-0">
      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1;
        return (
          <li key={step.id} className="relative flex gap-3 pb-5 last:pb-0">
            {!isLast ? (
              <span
                aria-hidden="true"
                className="absolute start-3 top-6 bottom-0 w-px bg-[var(--border)]"
              />
            ) : null}

            <span
              className={cn(
                "relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                step.status === "done" &&
                  "border-[var(--primary)] bg-[color-mix(in_srgb,var(--primary)_12%,var(--panel))] text-[var(--primary)]",
                step.status === "current" &&
                  "border-[var(--warning)] bg-[color-mix(in_srgb,var(--warning)_14%,var(--panel))] text-[var(--warning)]",
                step.status === "pending" &&
                  "border-[var(--border)] bg-[var(--panel)] text-[var(--text-3)]"
              )}
            >
              {step.status === "done" ? (
                <Check className="h-3 w-3" />
              ) : step.status === "current" ? (
                <CircleDot className="h-3 w-3" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
              )}
            </span>

            <div className="flex min-w-0 flex-1 items-center justify-between gap-2 pt-0.5">
              <span
                className={cn(
                  "text-[13px] font-medium",
                  step.status === "pending"
                    ? "text-[var(--text-3)]"
                    : "text-[var(--text)]"
                )}
              >
                {step.label}
              </span>
              {step.meta ? (
                <span className="font-mono text-[11px] text-[var(--text-3)]">
                  {step.meta}
                </span>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
