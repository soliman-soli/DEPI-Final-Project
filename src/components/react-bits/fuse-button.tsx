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
  onCommit: () => void | boolean | Promise<void | boolean>;
  onUndo: () => void | boolean | Promise<void | boolean>;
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

  const [busy, setBusy] = useState(false);

  const busyRef = useRef(false);
  const mountedRef = useRef(true);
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

  useEffect(() => {

    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      cleanup();
    };

  }, []);

  const finishFuse = () => {
    cleanup();
    setArmed(false);
    if (!expiredFiredRef.current) {
      expiredFiredRef.current = true;
      onExpire?.();
    }
  };

  const startTimer = (duration: number) => {

    cleanup();

    let remaining = Math.max(0, duration);
    let previousTick = performance.now();

    setRemainingSec(
      Math.ceil(remaining / 1000)
    );

    timerRef.current = window.setInterval(() => {

      const now = performance.now();

      const elapsed = now - previousTick;

      previousTick = now;

      if (
        hoveredRef.current &&
        pauseOnHover
      ) return;

      if (busyRef.current) return;

      remaining = Math.max(
        0,
        remaining - elapsed
      );

      setRemainingSec(
        Math.ceil(remaining / 1000)
      );

      if (remaining <= 0) {
        finishFuse();
      }

    }, 100);

    if (!reduce && rimRef.current) {

      const animation =
        rimRef.current.animate(OUTLINE, {
          duration,
          easing: "linear",
          fill: "forwards",
        });

      if (
        hoveredRef.current &&
        pauseOnHover
      ) {
        animation.pause();
      }

      animRef.current = animation;

    }

  };


  const handleArm = async () => {

    if (
      disabled ||
      armed ||
      busyRef.current
    ) return;

    busyRef.current = true;
    setBusy(true);

    expiredFiredRef.current = false;

    try {

      const result = await onCommit();

      if (!mountedRef.current) return;

      if (result === false) {

        setArmed(false);
        onExpire?.();

        return;

      }

      setArmed(true);

      setRemainingSec(
        Math.ceil(undoWindow / 1000)
      );

      startTimer(undoWindow);

    } catch {

      if (mountedRef.current) {
        setArmed(false);
        cleanup();
        onExpire?.();
      }

    } finally {

      busyRef.current = false;

      if (mountedRef.current) {
        setBusy(false);
      }

    }

  };


  const handleUndo = async () => {

    if (
      !armed ||
      disabled ||
      busyRef.current
    ) return;

    busyRef.current = true;
    setBusy(true);

    cleanup();

    try {

      const result = await onUndo();

      if (!mountedRef.current) return;

      if (result === false) {

        startTimer(
          Math.max(1, remainingSec) * 1000
        );

        return;

      }

      setArmed(false);

    } catch {

      if (mountedRef.current) {
        startTimer(
          Math.max(1, remainingSec) * 1000
        );
      }

    } finally {

      busyRef.current = false;

      if (mountedRef.current) {
        setBusy(false);
      }

    }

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
          disabled={disabled || busy}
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
          disabled={disabled || busy}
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
