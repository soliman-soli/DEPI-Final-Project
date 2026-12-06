"use client";

import React, { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface HoldButtonProps {
  children: ReactNode;
  holdingLabel?: ReactNode;
  icon?: ReactNode;
  holdTime?: number;
  disabled?: boolean;
  variant?: "ghost" | "destructive";
  onHold: () => void | Promise<void>;
  className?: string;
}

/** Flat hold-to-confirm button adapted from React Bits HoldButton (wave=false, glow=false, keyboard accessible). */
export function HoldButton({
  children,
  holdingLabel,
  icon,
  holdTime = 850,
  disabled = false,
  variant = "ghost",
  onHold,
  className,
}: HoldButtonProps) {
  const reduce = useReducedMotion();
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number>(0);
  const timerRef = useRef<number | null>(null);
  const completedRef = useRef(false);
  const hintId = useId();

  const stopHold = () => {
    window.cancelAnimationFrame(rafRef.current);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setHolding(false);
    setProgress(0);
  };

  useEffect(
    () => () => {
      window.cancelAnimationFrame(rafRef.current);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const startHold = () => {
    if (disabled || holding) return;
    completedRef.current = false;
    setHolding(true);

    if (reduce) {
      setProgress(1);
      timerRef.current = window.setTimeout(() => {
        completedRef.current = true;
        setHolding(false);
        setProgress(0);
        void onHold();
      }, Math.min(holdTime, 400));
      return;
    }

    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / holdTime);
      setProgress(p);
      if (p >= 1) {
        if (!completedRef.current) {
          completedRef.current = true;
          setHolding(false);
          setProgress(0);
          void onHold();
        }
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
  };

  const isDestructive = variant === "destructive";

  return (
    <button
      type="button"
      disabled={disabled}
      aria-describedby={hintId}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        startHold();
      }}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          stopHold();
        }
      }}
      className={cn(
        "relative inline-flex h-8 cursor-pointer select-none items-center gap-2 overflow-hidden rounded-[6px] px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] disabled:pointer-events-none disabled:opacity-50",
        isDestructive
          ? "border border-[var(--danger)] bg-[var(--panel)] text-[var(--danger-text)] hover:bg-[var(--hover)]"
          : "text-[var(--text-3)] hover:bg-[var(--hover)] hover:text-[var(--text)]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-y-0 start-0 transition-none",
          isDestructive ? "bg-[var(--danger)] opacity-25" : "bg-[var(--hover)]",
        )}
        style={{ width: `${Math.round(progress * 100)}%` }}
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {icon}
        <span>{holding && holdingLabel ? holdingLabel : children}</span>
      </span>
      <span id={hintId} className="sr-only">
        Press and hold to confirm
      </span>
    </button>
  );
}
