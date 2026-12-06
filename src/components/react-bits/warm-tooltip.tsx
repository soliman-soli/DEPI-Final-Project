"use client";

import React, { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export interface WarmTooltipProps {
  content: ReactNode;
  children: ReactNode;
  side?: "top" | "bottom";
  delay?: number;
  className?: string;
}

/** Flat accessible tooltip adapted from React Bits WarmTooltip (popBlur=0, lean=0, portal-positioned). */
export function WarmTooltip({
  content,
  children,
  side = "top",
  delay = 180,
  className = "",
}: WarmTooltipProps) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | null>(null);
  const tooltipId = useId();

  const updatePos = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    const clampedLeft = Math.min(Math.max(center, 120), window.innerWidth - 120);
    setCoords({
      left: clampedLeft,
      top: side === "top" ? rect.top - 8 : rect.bottom + 8,
    });
  };

  const handleOpen = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      updatePos();
      setOpen(true);
    }, delay);
  };

  const handleClose = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setOpen(false);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <>
      <span
        ref={triggerRef}
        aria-describedby={open ? tooltipId : undefined}
        onMouseEnter={handleOpen}
        onMouseLeave={handleClose}
        onFocus={handleOpen}
        onBlur={handleClose}
        className={`inline-flex items-center ${className}`}
      >
        {children}
      </span>

      {typeof document !== "undefined"
        ? createPortal(
            <AnimatePresence>
              {open && coords ? (
                <motion.div
                  id={tooltipId}
                  role="tooltip"
                  initial={reduce ? { opacity: 1 } : { opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.12 }}
                  style={{
                    position: "fixed",
                    top: coords.top,
                    left: coords.left,
                    transform:
                      side === "top"
                        ? "translate(-50%, -100%)"
                        : "translate(-50%, 0)",
                    zIndex: 70,
                  }}
                  className="pointer-events-none max-w-[260px] rounded-[6px] border border-[var(--border-strong)] bg-[var(--elevated)] px-2.5 py-1.5 text-[11px] leading-snug text-[var(--text)]"
                >
                  {content}
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}
