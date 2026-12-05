"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface ShinyTextProps {
  text: string;
  className?: string;
}

export function ShinyText({ text, className }: ShinyTextProps) {
  return (
    <span
      className={cn(
        "animate-shiny inline-block bg-gradient-to-r from-[var(--primary)] via-[var(--highlight)] to-[var(--primary)] bg-clip-text text-transparent font-medium",
        className
      )}
    >
      {text}
    </span>
  );
}
