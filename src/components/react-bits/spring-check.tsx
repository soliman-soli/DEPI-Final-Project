"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface SpringCheckProps {
  checked: boolean;
  size?: number;
  className?: string;
}

/** Calm zero-bounce completion check adapted from React Bits SpringCheck (bounce=0, flat CSS tokens). */
export function SpringCheck({
  checked,
  size = 20,
  className,
}: SpringCheckProps) {
  const reduce = useReducedMotion();

  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full border transition-colors duration-150",
        checked
          ? "border-[var(--success-text)] bg-[var(--success-text)] text-[var(--canvas)]"
          : "border-[var(--border-strong)] bg-transparent text-transparent",
        className,
      )}
    >
      <svg
        viewBox="0 0 16 16"
        className="h-3 w-3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <motion.path
          d="M3.5 8.2 6.5 11.2 12.5 5.2"
          initial={false}
          animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
          transition={
            reduce
              ? { duration: 0 }
              : { type: "spring", duration: 0.22, bounce: 0 }
          }
        />
      </svg>
    </span>
  );
}
