"use client";

import React, { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface DecryptedTextProps {
  text: string;
  triggerKey?: string | number;
  className?: string;
}

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%*";

export function DecryptedText({
  text,
  triggerKey,
  className,
}: DecryptedTextProps) {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(text);
      return;
    }

    let frame = 0;
    const totalFrames = 14;
    const timer = window.setInterval(() => {
      frame += 1;
      const revealedCount = Math.floor((frame / totalFrames) * text.length);
      const next = text
        .split("")
        .map((ch, idx) => {
          if (ch === " ") return " ";
          if (idx < revealedCount) return ch;
          return CHARS[Math.floor(Math.random() * CHARS.length)];
        })
        .join("");
      setDisplay(next);

      if (frame >= totalFrames) {
        setDisplay(text);
        window.clearInterval(timer);
      }
    }, 28);

    return () => window.clearInterval(timer);
  }, [text, triggerKey, prefersReduced]);

  return (
    <span className={cn("font-mono tracking-wider", className)}>
      {display}
    </span>
  );
}
