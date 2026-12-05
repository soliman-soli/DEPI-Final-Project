"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface GradientTextProps {
  text: string;
  className?: string;
}

export function GradientText({ text, className }: GradientTextProps) {
  return (
    <span
      className={cn(
        "animate-gradient-text inline-block bg-gradient-to-r from-[var(--primary)] via-[var(--highlight)] to-[var(--accent)] bg-clip-text text-transparent",
        className
      )}
    >
      {text}
    </span>
  );
}
