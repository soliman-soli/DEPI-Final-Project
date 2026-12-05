"use client";

import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/context";

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { dir } = useI18n();
  const prefersReduced = useReducedMotion();

  const slideOffset = dir === "rtl" ? -4 : 4;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={
          prefersReduced
            ? { opacity: 1 }
            : { opacity: 0, x: slideOffset }
        }
        animate={
          prefersReduced
            ? { opacity: 1 }
            : { opacity: 1, x: 0 }
        }
        exit={
          prefersReduced
            ? { opacity: 1 }
            : { opacity: 0, x: -slideOffset }
        }
        transition={{ duration: 0.15, ease: [0.2, 0, 0, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
