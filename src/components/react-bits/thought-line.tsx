"use client";

import React, { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatusMark, type StatusMarkStatus } from "@/components/react-bits/status-mark";

export interface ThoughtLineProps {
  title: string;
  count?: number;
  working?: boolean;
  status?: StatusMarkStatus;
  elapsedMs?: number;
  open: boolean;
  onToggle: () => void;
  rightSlot?: ReactNode;
  className?: string;
}

const fmtSeconds = (ms: number) =>
  ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)}s`;

/** Collapsible execution header adapted from React Bits ThoughtLine with live clock and zero shimmer/blur. */
export function ThoughtLine({
  title,
  count,
  working = false,
  status = "done",
  elapsedMs = 0,
  open,
  onToggle,
  rightSlot,
  className,
}: ThoughtLineProps) {
  const [liveMs, setLiveMs] = useState(0);

  useEffect(() => {
    if (!working) {
      setLiveMs(0);
      return;
    }
    const started = performance.now();
    const id = window.setInterval(() => {
      setLiveMs(performance.now() - started);
    }, 100);
    return () => window.clearInterval(id);
  }, [working]);

  const displayedMs = working ? liveMs : elapsedMs;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className={cn(
        "flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-start text-xs transition-colors hover:bg-[var(--hover)]",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        {open ? (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-3)]" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-3)] rtl:rotate-180" />
        )}
        <StatusMark status={status} size={15} />
        <span className="truncate font-medium text-[var(--text)]">{title}</span>
        {typeof count === "number" ? (
          <span className="shrink-0 font-mono text-[11px] text-[var(--text-3)] tabular-nums">
            ({count})
          </span>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {rightSlot}
        {working || displayedMs > 0 ? (
          <span
            aria-live={working ? "polite" : "off"}
            className="font-mono text-[11px] text-[var(--text-3)] tabular-nums"
          >
            {fmtSeconds(displayedMs)}
          </span>
        ) : null}
      </div>
    </button>
  );
}
