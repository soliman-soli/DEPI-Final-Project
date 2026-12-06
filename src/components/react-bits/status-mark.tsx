"use client";

import React, { useEffect, useLayoutEffect, useRef, type CSSProperties } from "react";
import { animate, useMotionValue, useReducedMotion } from "framer-motion";

export type StatusMarkStatus = "pending" | "running" | "done" | "failed" | "cancelled";

export interface StatusMarkProps {
  status?: StatusMarkStatus;
  progress?: number;
  size?: number;
  strokeWidth?: number;
  dashes?: number;
  spinDuration?: number;
  arcLength?: number;
  drawDuration?: number;
  color?: string;
  doneColor?: string;
  errorColor?: string;
  mutedColor?: string;
  className?: string;
  style?: CSSProperties;
}

const UI = { type: "spring" as const, duration: 0.28, bounce: 0 };
const MORPH = { duration: 0.25, ease: [0.77, 0, 0.175, 1] as [number, number, number, number] };
const CHECK = "M7.5 12.25 10.5 15.25 16.75 8.75";
const CROSS = "M8.5 8.5 15.5 15.5M15.5 8.5 8.5 15.5";
const IDLE_DASH = 0.3;

const TEXT: Record<StatusMarkStatus, string> = {
  pending: "Pending",
  running: "In progress",
  done: "Completed",
  failed: "Failed",
  cancelled: "Blocked",
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Morphing SVG status mark adapted from React Bits StatusMark (flat tokens, bounce: 0). */
export function StatusMark({
  status = "pending",
  progress,
  size = 16,
  strokeWidth = 2,
  dashes = 8,
  spinDuration = 1100,
  arcLength = 0.68,
  drawDuration = 220,
  color = "var(--primary)",
  doneColor = "var(--success)",
  errorColor = "var(--danger)",
  mutedColor = "var(--text-3)",
  className = "",
  style,
}: StatusMarkProps) {
  const reduce = useReducedMotion();
  const r = 10 - strokeWidth / 2;
  const C = 2 * Math.PI * r;
  const P = C / Math.max(1, dashes);
  const determinate =
    status === "running" && typeof progress === "number" && Number.isFinite(progress);
  const indeterminate = status === "running" && !determinate;
  const solid = status === "running" || status === "done" || status === "failed" || status === "cancelled";
  const targetArc = indeterminate ? arcLength : determinate ? clamp01(progress as number) : 1;

  const mode = useMotionValue(solid ? 1 : 0);
  const arc = useMotionValue(targetArc);
  const travel = useMotionValue(0);
  const ringRef = useRef<SVGCircleElement>(null);
  const geo = useRef({ C, P });
  geo.current = { C, P };
  const gen = useRef(0);

  const writeDash = () => {
    const g = geo.current;
    const m = mode.get();
    const a = arc.get();
    const dash = IDLE_DASH * g.P + (a * g.C - IDLE_DASH * g.P) * m;
    const gap = (1 - IDLE_DASH) * g.P + ((1 - a) * g.C - (1 - IDLE_DASH) * g.P) * m;
    ringRef.current?.setAttribute("stroke-dasharray", `${Math.max(0, dash)} ${Math.max(0, gap)}`);
  };

  useLayoutEffect(() => {
    writeDash();
    ringRef.current?.setAttribute("stroke-dashoffset", String(travel.get()));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [C, P]);

  useEffect(() => {
    const offs = [
      mode.on("change", writeDash),
      arc.on("change", writeDash),
      travel.on("change", (v: number) =>
        ringRef.current?.setAttribute("stroke-dashoffset", String(v)),
      ),
    ];
    return () => {
      offs.forEach((off) => off());
      mode.stop();
      arc.stop();
      travel.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const g = ++gen.current;
    if (reduce) {
      mode.jump(solid ? 1 : 0);
      arc.jump(targetArc);
      travel.jump(0);
      return;
    }
    if (mode.get() === 0) arc.jump(targetArc);
    animate(mode, solid ? 1 : 0, MORPH);
    animate(arc, targetArc, UI);
    if (indeterminate) {
      const t0 = travel.get();
      animate(travel, [t0, t0 - C], {
        duration: spinDuration / 1000,
        ease: "linear",
        repeat: Infinity,
      });
      return;
    }
    const unit = determinate ? C : P;
    const to = Math.floor(travel.get() / unit) * unit;
    animate(travel, to, UI).then(() => {
      if (gen.current === g) travel.jump(0);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, determinate, targetArc, reduce, C, P, spinDuration]);

  const spoken =
    TEXT[status] +
    (determinate ? `, ${Math.round(clamp01(progress as number) * 100)}%` : "");

  return (
    <span
      className={`group relative inline-flex shrink-0 items-center align-middle leading-none ${className}`}
      data-status={status}
      style={
        {
          "--sm-color": status === "pending" ? mutedColor : color,
          "--sm-done": doneColor,
          "--sm-error": errorColor,
          "--sm-stroke": strokeWidth,
          "--sm-draw": `${drawDuration}ms`,
          "--sm-check-delay": "90ms",
          ...style,
        } as CSSProperties
      }
    >
      <svg
        className="shrink-0 overflow-visible text-[var(--sm-color)] transition-colors duration-150 group-data-[status=done]:text-[var(--sm-done)] group-data-[status=failed]:text-[var(--sm-error)] group-data-[status=cancelled]:text-[var(--sm-error)]"
        viewBox="0 0 24 24"
        width={size}
        height={size}
        role="img"
        aria-label={spoken}
      >
        <circle
          className="fill-none stroke-current opacity-0 transition-opacity duration-150 group-data-[status=running]:opacity-20"
          style={{ strokeWidth: "var(--sm-stroke)" }}
          cx="12"
          cy="12"
          r={r}
          transform="rotate(-90 12 12)"
        />
        <circle
          ref={ringRef}
          className="fill-none stroke-current opacity-60 transition-opacity duration-150 group-data-[status=running]:opacity-100 group-data-[status=done]:opacity-100 group-data-[status=failed]:opacity-100 group-data-[status=cancelled]:opacity-100"
          style={{ strokeWidth: "var(--sm-stroke)", strokeLinecap: "round" }}
          cx="12"
          cy="12"
          r={r}
          transform="rotate(-90 12 12)"
        />
        <path
          className="fill-none stroke-current opacity-0 [stroke-dasharray:1_2] [stroke-dashoffset:1.05] [stroke-linecap:round] [stroke-linejoin:round] transition-[stroke-dashoffset,opacity] duration-150 group-data-[status=done]:opacity-100 group-data-[status=done]:[stroke-dashoffset:0] group-data-[status=done]:delay-[90ms] motion-reduce:[stroke-dashoffset:0]"
          style={{ strokeWidth: "var(--sm-stroke)" }}
          d={CHECK}
          pathLength="1"
        />
        <path
          className="fill-none stroke-current opacity-0 [stroke-dasharray:1_2] [stroke-dashoffset:1.05] [stroke-linecap:round] [stroke-linejoin:round] transition-[stroke-dashoffset,opacity] duration-150 group-data-[status=failed]:opacity-100 group-data-[status=failed]:[stroke-dashoffset:0] group-data-[status=cancelled]:opacity-100 group-data-[status=cancelled]:[stroke-dashoffset:0] group-data-[status=failed]:delay-[90ms] group-data-[status=cancelled]:delay-[90ms] motion-reduce:[stroke-dashoffset:0]"
          style={{ strokeWidth: "var(--sm-stroke)" }}
          d={CROSS}
          pathLength="1"
        />
      </svg>
    </span>
  );
}
