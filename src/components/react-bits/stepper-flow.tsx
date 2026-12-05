"use client";

import React from "react";
import { Check, CircleDot } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepItem {
  id: string;
  title: string;
  subtitle?: string;
  status: "done" | "active" | "pending";
  badge?: string;
}

interface StepperFlowProps {
  steps: StepItem[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  className?: string;
}

export function StepperFlow({
  steps,
  selectedId,
  onSelect,
  className,
}: StepperFlowProps) {
  return (
    <div className={cn("flex flex-col gap-3 lg:flex-row lg:items-stretch", className)}>
      {steps.map((step, index) => {
        const isSelected = selectedId === step.id;
        const isClickable = Boolean(onSelect);
        return (
          <React.Fragment key={step.id}>
            <button
              type="button"
              disabled={!isClickable}
              onClick={() => onSelect?.(step.id)}
              className={cn(
                "flex flex-1 flex-col items-start gap-2 rounded-[14px] border p-4 text-start transition-all",
                isClickable ? "cursor-pointer hover:border-[var(--primary)]" : "cursor-default",
                isSelected
                  ? "border-[var(--primary)] bg-[color-mix(in_srgb,var(--primary)_10%,var(--surface))] emerald-glow"
                  : "border-[var(--border)] bg-[var(--surface)]"
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={cn(
                    "inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold",
                    step.status === "done" &&
                      "bg-[var(--primary)] text-white",
                    step.status === "active" &&
                      "bg-[color-mix(in_srgb,var(--warning)_22%,transparent)] text-[var(--warning)] ring-1 ring-[var(--warning)]",
                    step.status === "pending" &&
                      "bg-[color-mix(in_srgb,var(--border)_70%,transparent)] text-[var(--muted)]"
                  )}
                >
                  {step.status === "done" ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : step.status === "active" ? (
                    <CircleDot className="h-3.5 w-3.5" />
                  ) : (
                    index + 1
                  )}
                </span>
                {step.badge ? (
                  <span className="rounded-full border border-[var(--border)] px-2 py-0.5 font-mono text-[11px] text-[var(--muted)]">
                    {step.badge}
                  </span>
                ) : null}
              </div>
              <div className="text-sm font-semibold text-[var(--text)]">
                {step.title}
              </div>
              {step.subtitle ? (
                <div className="text-xs text-[var(--muted)]">{step.subtitle}</div>
              ) : null}
            </button>

            {index < steps.length - 1 ? (
              <div
                aria-hidden="true"
                className="flex items-center justify-center py-0.5 lg:py-0"
              >
                <div
                  className={cn(
                    "h-5 w-0.5 lg:h-0.5 lg:w-5 rounded-full transition-colors",
                    step.status === "done"
                      ? "bg-[var(--primary)]"
                      : "bg-[var(--border)]"
                  )}
                />
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </div>
  );
}
