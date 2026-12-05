"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface MagicBentoProps {
  children: React.ReactNode;
  className?: string;
}

export function MagicBento({ children, className }: MagicBentoProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5",
        className
      )}
    >
      {children}
    </div>
  );
}

interface MagicBentoCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function MagicBentoCard({
  children,
  className,
  ...props
}: MagicBentoCardProps) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--primary)] emerald-glow",
        className
      )}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--primary)]/50 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
      />
      {children}
    </div>
  );
}
