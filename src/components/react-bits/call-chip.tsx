"use client";

import React, { useEffect, useRef } from "react";
import { Check, RefreshCw } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type CallChipStatus = "idle" | "running" | "done" | "error";

export interface CallChipProps {
  name: string;
  status?: CallChipStatus;
  durationMs?: number;
  expectedMs?: number;
  showTimer?: boolean;
  onRetry?: () => void;
  className?: string;
}

const fmtMs = (ms: number) =>
  ms < 10000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;

/** Flat layer-call badge adapted from React Bits CallChip with live ms ticker and zero loud washes. */
export function CallChip({
  name,
  status = "done",
  durationMs,
  expectedMs = 2000,
  showTimer = true,
  onRetry,
  className,
}: CallChipProps) {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (status !== "running") {
      if (timerRef.current && typeof durationMs === "number") {
        timerRef.current.textContent = fmtMs(durationMs);
      }
      return;
    }
    const start = performance.now();
    const update = () => {
      if (timerRef.current) {
        timerRef.current.textContent = fmtMs(performance.now() - start);
      }
    };
    update();
    if (reduce) {
      const id = window.setInterval(update, 120);
      return () => window.clearInterval(id);
    }
    let raf = 0;
    const tick = () => {
      update();
      raf = window.requestAnimationFrame(tick);
    };
    tick();
    return () => window.cancelAnimationFrame(raf);
  }, [status, durationMs, reduce]);

  useEffect(() => {
    if (status === "error" && !reduce && rootRef.current) {
      rootRef.current.animate(
        [
          { transform: "translateX(0px)" },
          { transform: "translateX(-3px)" },
          { transform: "translateX(3px)" },
          { transform: "translateX(0px)" },
        ],
        { duration: 280, easing: "ease-out" },
      );
    }
  }, [status, reduce]);

  return (
    <span
      ref={rootRef}
      role="status"
      aria-busy={status === "running" || undefined}
      className={cn(
        "relative inline-flex items-center gap-1.5 overflow-hidden rounded-[4px] border border-[var(--border)] bg-[var(--panel)] px-1.5 py-0.5 text-[11px] leading-none",
        status === "error" && onRetry ? "cursor-pointer hover:bg-[var(--hover)]" : "",
        className,
      )}
      onClick={status === "error" && onRetry ? onRetry : undefined}
    >
      {status === "running" && !reduce ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 start-0 w-full origin-left bg-[var(--hover)] opacity-80"
          style={{
            animation: `none`,
            transition: `transform ${expectedMs}ms linear`,
          }}
        />
      ) : null}

      <span className="relative inline-flex items-center gap-1">
        {status === "done" ? (
          <Check className="h-2.5 w-2.5 text-[var(--success-text)]" />
        ) : status === "error" ? (
          <RefreshCw className="h-2.5 w-2.5 text-[var(--danger-text)]" />
        ) : (
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              status === "running" ? "bg-[var(--primary)]" : "bg-[var(--text-3)]",
            )}
          />
        )}
        <span className="font-medium text-[var(--text-2)]">{name}</span>
      </span>

      {showTimer ? (
        <span
          ref={timerRef}
          className="relative font-mono text-[10px] text-[var(--text-3)] tabular-nums"
        >
          {typeof durationMs === "number" ? fmtMs(durationMs) : "—"}
        </span>
      ) : null}
    </span>
  );
}
