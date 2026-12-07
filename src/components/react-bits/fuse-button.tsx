"use client";

import React, { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface FuseButtonProps {
  label: string;
  undoLabel?: string;
  icon?: ReactNode;
  undoWindow?: number;
  pauseOnHover?: boolean;
  disabled?: boolean;
  onCommit: () => void | Promise<void>;
  onUndo: () => void | Promise<void>;
  onExpire?: () => void;
  className?: string;
}

const OUTLINE: Keyframe[] = [{ strokeDashoffset: 0 }, { strokeDashoffset: -1 }];

/** Primary button with built-in timed undo fuse adapted from React Bits FuseButton (flat tokens, zero glow). */
export function FuseButton({
  label,
  undoLabel = "Undo",
  icon,
  undoWindow = 10000,
  pauseOnHover = true,
  disabled = false,
  onCommit,
  onUndo,
  onExpire,
  className,
}: FuseButtonProps) {
  const reduce = useReducedMotion();
  const [armed, setArmed] = useState(false);
  const [remainingSec, setRemainingSec] = useState(Math.ceil(undoWindow / 1000));
  const rimRef = useRef<SVGRectElement>(null);
  const animRef = useRef<Animation | null>(null);
  const timerRef = useRef<number | null>(null);
  const hoveredRef = useRef(false);
  const expiredFiredRef = useRef(false);
  const statusId = useId();

  const cleanup = () => {
    animRef.current?.cancel();
    animRef.current = null;
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => cleanup, []);

  const finishFuse = () => {
    cleanup();
    setArmed(false);
    if (!expiredFiredRef.current) {
      expiredFiredRef.current = true;
      onExpire?.();
    }
  };

  const handleArm = async () => {
    if (disabled || armed) return;
    expiredFiredRef.current = false;
    setArmed(true);
    setRemainingSec(Math.ceil(undoWindow / 1000));

    await onCommit();

    const deadline = Date.now() + undoWindow;
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      if (hoveredRef.current && pauseOnHover) return;
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0) {
        finishFuse();
      }
    }, 200);

    if (!reduce && rimRef.current) {
      const a = rimRef.current.animate(OUTLINE, {
        duration: undoWindow,
        easing: "linear",
        fill: "forwards",
      });
      a.onfinish = finishFuse;
      animRef.current = a;
    }
  };

  const handleUndo = async () => {
    if (!armed) return;
    cleanup();
    setArmed(false);
    await onUndo();
  };

  return (
    <span
      className={cn(
        "relative inline-flex select-none overflow-hidden rounded-[6px]",
        className,
      )}
      onMouseEnter={() => {
        hoveredRef.current = true;
        if (pauseOnHover && animRef.current?.playState === "running") {
          animRef.current.pause();
        }
      }}
      onMouseLeave={() => {
        hoveredRef.current = false;
        if (pauseOnHover && animRef.current?.playState === "paused") {
          animRef.current.play();
        }
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && armed) {
          e.preventDefault();
          void handleUndo();
        }
      }}
    >
      {!armed ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => void handleArm()}
          className="inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] bg-[var(--primary)] px-3 text-xs font-medium text-[var(--primary-text)] transition-colors hover:bg-[var(--primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] disabled:pointer-events-none disabled:opacity-50"
        >
          {icon}
          <span>{label}</span>
        </button>
      ) : (
        <button
          type="button"
          aria-describedby={statusId}
          onClick={() => void handleUndo()}
          className="relative inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--elevated)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>
            {undoLabel} ({remainingSec}s)
          </span>
        </button>
      )}

      {armed && !reduce ? (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          viewBox="0 0 100 32"
          preserveAspectRatio="none"
        >
          <rect
            ref={rimRef}
            x="0.75"
            y="0.75"
            width="98.5"
            height="30.5"
            rx="5"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="1.5"
            pathLength="1"
            strokeDasharray="1 1"
          />
        </svg>
      ) : null}

      <span id={statusId} className="sr-only" aria-live="polite">
        {armed ? `${undoLabel} available for ${remainingSec} seconds` : ""}
      </span>
    </span>
  );
}
