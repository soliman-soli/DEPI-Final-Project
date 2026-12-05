"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface AuroraProps {
  className?: string;
}

export function Aurora({ className }: AuroraProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className
      )}
    >
      <div
        className="animate-aurora absolute -top-1/3 start-1/4 h-[38rem] w-[38rem] rounded-full opacity-30 dark:opacity-25 blur-[110px]"
        style={{
          background:
            "radial-gradient(circle at center, var(--primary) 0%, var(--accent) 45%, transparent 72%)",
        }}
      />
      <div
        className="animate-aurora absolute -bottom-1/4 end-1/4 h-[34rem] w-[34rem] rounded-full opacity-25 dark:opacity-20 blur-[120px]"
        style={{
          animationDelay: "-6s",
          background:
            "radial-gradient(circle at center, var(--highlight) 0%, var(--primary) 50%, transparent 75%)",
        }}
      />
      <div className="soft-grid-bg absolute inset-0 opacity-45 dark:opacity-25 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
    </div>
  );
}
