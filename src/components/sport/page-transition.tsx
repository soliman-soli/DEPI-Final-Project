"use client";

import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/context";

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { dir } = useI18n();
  const prefersReduced = useReducedMotion();

  const slideOffset = dir === "rtl" ? -8 : 8;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pathname}
        initial={
          prefersReduced
            ? { opacity: 0 }
            : { opacity: 0, x: slideOffset }
        }
        animate={
          prefersReduced
            ? { opacity: 1 }
            : { opacity: 1, x: 0 }
        }
        exit={
          prefersReduced
            ? { opacity: 0 }
            : { opacity: 0, x: -slideOffset }
        }
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

export function ScrollReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
