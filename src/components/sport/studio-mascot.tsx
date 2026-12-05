"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface StudioMascotProps {
  size?: number;
  mood?: "cheer" | "alert" | "calm";
  className?: string;
}

export function StudioMascot({
  size = 156,
  mood = "cheer",
  className,
}: StudioMascotProps) {
  const prefersReduced = useReducedMotion();

  const accentStroke =
    mood === "alert"
      ? "var(--danger)"
      : mood === "calm"
        ? "var(--accent)"
        : "var(--highlight)";

  return (
    <motion.div
      initial={prefersReduced ? false : { scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 220, damping: 18 }}
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <motion.svg
        viewBox="0 0 180 180"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full drop-shadow-[0_14px_26px_rgba(16,185,129,0.28)]"
        animate={
          prefersReduced
            ? undefined
            : {
                y: [0, -7, 0],
              }
        }
        transition={{
          duration: 3.6,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        role="img"
        aria-label="Match-Day Studio Emerald Referee Mascot"
      >
        {/* Whistle Lanyard Ring */}
        <circle
          cx="90"
          cy="22"
          r="9"
          stroke={accentStroke}
          strokeWidth="5"
          fill="var(--surface)"
        />
        <rect x="84" y="28" width="12" height="12" rx="4" fill="var(--primary)" />

        {/* Left Waving Arm */}
        <motion.g
          style={{ originX: "40px", originY: "102px" }}
          animate={
            prefersReduced
              ? undefined
              : {
                  rotate: [0, -14, 4, -10, 0],
                }
          }
          transition={{
            duration: 2.8,
            repeat: Infinity,
            repeatDelay: 1.8,
            ease: "easeInOut",
          }}
        >
          <path
            d="M42 102 C22 92, 16 74, 24 62"
            stroke="var(--primary)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <circle cx="24" cy="60" r="9" fill={accentStroke} />
        </motion.g>

        {/* Right Controller/Whistle Arm */}
        <path
          d="M138 104 C156 112, 160 124, 152 134"
          stroke="var(--primary)"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <circle cx="151" cy="135" r="8" fill="var(--accent)" />

        {/* Main Body (Rounded Controller + Whistle Silhouette) */}
        <rect
          x="36"
          y="40"
          width="108"
          height="98"
          rx="42"
          fill="var(--primary)"
        />
        {/* Subtle inner sheen */}
        <rect
          x="44"
          y="47"
          width="92"
          height="84"
          rx="36"
          fill="url(#mascotGrad)"
          opacity="0.45"
        />

        {/* Visor / Screen Face */}
        <rect
          x="50"
          y="62"
          width="80"
          height="48"
          rx="20"
          fill="#07110F"
          stroke={accentStroke}
          strokeWidth="2.5"
        />

        {/* Expressive Blinking Eyes */}
        <motion.g
          style={{ originY: "84px" }}
          animate={
            prefersReduced
              ? undefined
              : {
                  scaleY: [1, 1, 0.08, 1, 1],
                }
          }
          transition={{
            duration: 4.2,
            times: [0, 0.9, 0.94, 0.98, 1],
            repeat: Infinity,
          }}
        >
          <ellipse cx="74" cy="84" rx="7" ry="9" fill="#E6F4F1" />
          <circle cx="76" cy="82" r="3" fill="var(--primary)" />
          <ellipse cx="106" cy="84" rx="7" ry="9" fill="#E6F4F1" />
          <circle cx="108" cy="82" r="3" fill="var(--primary)" />
        </motion.g>

        {/* Smile / Whistle Mouth */}
        {mood === "alert" ? (
          <circle cx="90" cy="99" r="4.5" fill="var(--danger)" />
        ) : (
          <path
            d="M81 97 Q90 105 99 97"
            stroke="#2DD4BF"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}

        {/* Referee Stripes / D-Pad Badge on Chest */}
        <rect x="64" y="118" width="52" height="10" rx="5" fill="#07110F" opacity="0.35" />
        <circle cx="75" cy="123" r="3" fill="var(--warning)" />
        <circle cx="90" cy="123" r="3" fill="#E6F4F1" />
        <circle cx="105" cy="123" r="3" fill="#2DD4BF" />

        {/* Little Feet */}
        <rect x="62" y="136" width="18" height="14" rx="7" fill="var(--accent)" />
        <rect x="100" y="136" width="18" height="14" rx="7" fill="var(--accent)" />

        <defs>
          <linearGradient id="mascotGrad" x1="44" y1="47" x2="136" y2="131" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2DD4BF" />
            <stop offset="1" stopColor="#059669" stopOpacity="0" />
          </linearGradient>
        </defs>
      </motion.svg>
    </motion.div>
  );
}
