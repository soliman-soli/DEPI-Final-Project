"use client";

import React, { useRef, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface AnimatedListProps<T> {
  items: T[];
  getKey: (item: T) => string;
  selectedKey?: string | null;
  onSelect: (item: T, index: number) => void;
  renderItem: (item: T, isSelected: boolean) => ReactNode;
  ariaLabel?: string;
  className?: string;
}

/** Keyboard-navigable flat list adapted from React Bits AnimatedList (no gradients/shadows, ArrowUp/ArrowDown/Enter). */
export function AnimatedList<T>({
  items,
  getKey,
  selectedKey,
  onSelect,
  renderItem,
  ariaLabel = "List",
  className,
}: AnimatedListProps<T>) {
  const reduce = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedIndex = items.findIndex((it) => getKey(it) === selectedKey);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (items.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const nextIdx =
        selectedIndex < 0 ? 0 : Math.min(items.length - 1, selectedIndex + 1);
      onSelect(items[nextIdx], nextIdx);
      const btn = containerRef.current?.querySelectorAll<HTMLButtonElement>(
        "[role='option']",
      )[nextIdx];
      btn?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prevIdx =
        selectedIndex < 0 ? 0 : Math.max(0, selectedIndex - 1);
      onSelect(items[prevIdx], prevIdx);
      const btn = containerRef.current?.querySelectorAll<HTMLButtonElement>(
        "[role='option']",
      )[prevIdx];
      btn?.scrollIntoView({ block: "nearest" });
    }
  };

  return (
    <div
      ref={containerRef}
      role="listbox"
      tabIndex={0}
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn(
        "divide-y divide-[var(--border)] focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--border-strong)]",
        className,
      )}
    >
      {items.map((item, idx) => {
        const key = getKey(item);
        const isSelected = key === selectedKey;
        return (
          <motion.button
            key={key}
            type="button"
            role="option"
            aria-selected={isSelected}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: reduce ? 0 : 0.12 }}
            onClick={() => onSelect(item, idx)}
            className={cn(
              "flex w-full cursor-pointer items-start justify-between gap-3 px-4 py-3 text-start transition-colors focus-visible:outline-none",
              isSelected ? "bg-[var(--hover)]" : "hover:bg-[var(--hover)]",
            )}
          >
            {renderItem(item, isSelected)}
          </motion.button>
        );
      })}
    </div>
  );
}
