"use client";

import React, { useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function SpotlightCard({
  children,
  className,
  ...props
}: SpotlightCardProps) {
  const prefersReduced = useReducedMotion();
  const divRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={divRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => !prefersReduced && setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={cn(
        "card-surface relative overflow-hidden p-5 transition-colors duration-150 hover:border-[var(--border-strong)]",
        className
      )}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px transition-opacity duration-200"
        style={{
          opacity,
          background: `radial-gradient(380px circle at ${pos.x}px ${pos.y}px, color-mix(in srgb, var(--primary) 6%, transparent), transparent 48%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
