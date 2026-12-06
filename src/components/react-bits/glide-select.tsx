"use client";

import React, { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface GlideSelectOption {
  value: string;
  label: ReactNode;
  tag?: string;
}

export interface GlideSelectProps {
  options: GlideSelectOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

/** Flat accessible listbox adapted from React Bits GlideSelect (zero blur, RTL-safe, keyboard navigable). */
export function GlideSelect({
  options,
  value,
  onChange,
  disabled = false,
  ariaLabel = "Select option",
  className,
}: GlideSelectProps) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState<number>(() =>
    Math.max(
      0,
      options.findIndex((o) => o.value === value),
    ),
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const selectedOption = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const idx = options.findIndex((o) => o.value === value);
    if (idx >= 0) setHighlighted(idx);

    const onDocPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocPointerDown);
    return () => document.removeEventListener("mousedown", onDocPointerDown);
  }, [open, options, value]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open && (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      setOpen(true);
      return;
    }
    if (!open) return;

    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted((i) => (i + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted((i) => (i - 1 + options.length) % options.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const opt = options[highlighted];
      if (opt) {
        onChange(opt.value);
        setOpen(false);
      }
    }
  };

  return (
    <div ref={rootRef} className={cn("relative", className)} onKeyDown={handleKeyDown}>
      <button
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => setOpen((p) => !p)}
        className="flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-[6px] border border-[var(--border-strong)] bg-[var(--panel)] px-3 text-start text-[13px] text-[var(--text)] transition-colors hover:bg-[var(--hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--primary)] disabled:pointer-events-none disabled:opacity-50"
      >
        <span className="truncate">{selectedOption?.label}</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-[var(--text-3)] transition-transform duration-150",
            open ? "rotate-180" : "",
          )}
        />
      </button>

      {open ? (
        <div
          id={menuId}
          role="listbox"
          className="absolute inset-x-0 top-full z-40 mt-1.5 overflow-hidden rounded-[6px] border border-[var(--border-strong)] bg-[var(--elevated)] p-1"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isActive = idx === highlighted;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlighted(idx)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className="relative flex w-full cursor-pointer items-center justify-between gap-2 rounded-[4px] px-2.5 py-2 text-start text-[13px] text-[var(--text)]"
              >
                {isActive ? (
                  <motion.span
                    layoutId="glide-select-active"
                    transition={
                      reduce
                        ? { duration: 0 }
                        : { type: "spring", duration: 0.16, bounce: 0 }
                    }
                    className="absolute inset-0 rounded-[4px] bg-[var(--hover)]"
                  />
                ) : null}
                <span className="relative z-10 flex min-w-0 items-center gap-2">
                  <Check
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      isSelected ? "text-[var(--accent)] opacity-100" : "opacity-0",
                    )}
                  />
                  <span className="truncate">{opt.label}</span>
                </span>
                {opt.tag ? (
                  <span className="relative z-10 shrink-0 font-mono text-[11px] text-[var(--text-3)]">
                    {opt.tag}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
