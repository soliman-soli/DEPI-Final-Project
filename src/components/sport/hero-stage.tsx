"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Flag,
  Gamepad2,
  Megaphone,
  ShieldCheck,
  Trophy,
  Zap,
} from "lucide-react";
import { StudioMascot } from "@/components/sport/studio-mascot";

const ORBIT_ITEMS = [
  {
    id: "gamepad",
    icon: Gamepad2,
    label: "Telemetry",
    color: "text-[var(--primary)]",
    angle: 0,
  },
  {
    id: "trophy",
    icon: Trophy,
    label: "MVP",
    color: "text-[var(--warning)]",
    angle: 60,
  },
  {
    id: "shield",
    icon: ShieldCheck,
    label: "Compliance",
    color: "text-[var(--accent)]",
    angle: 120,
  },
  {
    id: "whistle",
    icon: Megaphone,
    label: "VAR Call",
    color: "text-[var(--highlight)]",
    angle: 180,
  },
  {
    id: "flag",
    icon: Flag,
    label: "Fair Play",
    color: "text-[var(--danger)]",
    angle: 240,
  },
  {
    id: "bolt",
    icon: Zap,
    label: "n8n Live",
    color: "text-[var(--warning)]",
    angle: 300,
  },
];

export function HeroStage() {
  const prefersReduced = useReducedMotion();

  return (
    <div className="relative mx-auto flex h-[310px] w-[310px] items-center justify-center sm:h-[360px] sm:w-[360px]">
      {/* Outer Ambient Glow Ring */}
      <div
        aria-hidden="true"
        className="absolute inset-4 rounded-full bg-gradient-to-tr from-[var(--primary)]/20 via-[var(--accent)]/15 to-[var(--warning)]/15 blur-2xl"
      />

      {/* Circular Broadcast Stage */}
      <div className="relative flex h-[220px] w-[220px] items-center justify-center rounded-full border-2 border-[var(--primary)]/35 bg-[color-mix(in_srgb,var(--surface)_88%,var(--primary)_12%)] shadow-[0_0_60px_-10px_color-mix(in_srgb,var(--primary)_45%,transparent)] sm:h-[250px] sm:w-[250px]">
        <div
          aria-hidden="true"
          className="absolute inset-3 rounded-full border border-dashed border-[var(--border)]"
        />
        <StudioMascot size={162} mood="cheer" />
      </div>

      {/* Orbiting Floating Chips */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        animate={prefersReduced ? undefined : { rotate: 360 }}
        transition={{ duration: 38, repeat: Infinity, ease: "linear" }}
      >
        {ORBIT_ITEMS.map((item, idx) => {
          const Icon = item.icon;
          const rad = (item.angle * Math.PI) / 180;
          const radiusPct = 44;
          const x = (50 + radiusPct * Math.cos(rad)).toFixed(2);
          const y = (50 + radiusPct * Math.sin(rad)).toFixed(2);

          return (
            <div
              key={item.id}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              <motion.div
                animate={
                  prefersReduced
                    ? undefined
                    : {
                        rotate: -360,
                        y: [0, idx % 2 === 0 ? -5 : 5, 0],
                      }
                }
                transition={{
                  rotate: { duration: 38, repeat: Infinity, ease: "linear" },
                  y: {
                    duration: 2.6 + idx * 0.35,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                }}
                className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-[var(--border)] bg-[var(--surface)]/95 shadow-md backdrop-blur-sm"
              >
                <Icon className={`h-5 w-5 ${item.color}`} />
              </motion.div>
            </div>
          );
        })}
      </motion.div>
    </div>
  );
}
