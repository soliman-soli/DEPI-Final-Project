"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface DockItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
}

interface DockProps {
  items: DockItem[];
  className?: string;
}

export function Dock({ items, className }: DockProps) {
  return (
    <nav
      aria-label="Mobile quick navigation"
      className={cn(
        "fixed bottom-3 start-1/2 z-40 flex -translate-x-1/2 rtl:translate-x-1/2 items-center gap-1 rounded-[14px] border border-[var(--border)] bg-[var(--surface)]/95 px-2 py-1.5 shadow-lg backdrop-blur-md lg:hidden",
        className
      )}
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-label={item.label}
          title={item.label}
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-[10px] transition-all duration-150 hover:scale-105",
            item.active
              ? "bg-[var(--primary)] text-white shadow-sm"
              : "text-[var(--muted)] hover:bg-[color-mix(in_srgb,var(--primary)_12%,transparent)] hover:text-[var(--primary)]"
          )}
        >
          {item.icon}
        </Link>
      ))}
    </nav>
  );
}
