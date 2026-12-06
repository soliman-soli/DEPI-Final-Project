"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  size?: "sm" | "xs";
  className?: string;
}

/** Calm zero-bounce segmented control replacing RubberSegment (uses CSS tokens, bounce: 0, RTL-safe). */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  size = "sm",
  className,
}: SegmentedControlProps<T>) {
  const reduce = useReducedMotion();

  return (
    <div
      role="radiogroup"
      className={cn(
        "inline-flex flex-wrap items-center gap-0.5 rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-0.5",
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "relative cursor-pointer rounded-[4px] font-medium transition-colors",
              size === "xs" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
              active
                ? "text-[var(--text)]"
                : "text-[var(--text-3)] hover:text-[var(--text-2)]",
            )}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                transition={
                  reduce
                    ? { duration: 0 }
                    : { type: "spring", duration: 0.16, bounce: 0 }
                }
                className="absolute inset-0 rounded-[4px] border border-[var(--border-strong)] bg-[var(--panel)]"
              />
            ) : null}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
