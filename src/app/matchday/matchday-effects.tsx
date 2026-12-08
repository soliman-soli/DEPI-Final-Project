
"use client";

import { useEffect } from "react";

export default function MatchdayEffects() {
  useEffect(() => {
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    );

    if (reducedMotion.matches || !finePointer.matches) {
      return;
    }

    const hero = document.querySelector<HTMLElement>(
      ".nms-studio .nms-hero"
    );

    if (!hero) return;

    let frame = 0;
    let x = 0.5;
    let y = 0.5;

    const update = () => {
      hero.style.setProperty(
        "--nms-mouse-x",
        `${(x - 0.5) * -32}px`
      );

      hero.style.setProperty(
        "--nms-mouse-y",
        `${(y - 0.5) * -22}px`
      );

      hero.style.setProperty(
        "--nms-image-scale",
        "1.07"
      );

      hero.style.setProperty(
        "--nms-light-x",
        `${x * 100}%`
      );

      hero.style.setProperty(
        "--nms-light-y",
        `${y * 100}%`
      );

      hero.style.setProperty(
        "--nms-light-opacity",
        "1"
      );

      frame = 0;
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;

      const rect = hero.getBoundingClientRect();

      if (!rect.width || !rect.height) return;

      x = (event.clientX - rect.left) / rect.width;
      y = (event.clientY - rect.top) / rect.height;

      if (!frame) {
        frame = requestAnimationFrame(update);
      }
    };

    const reset = () => {
      cancelAnimationFrame(frame);

      frame = 0;

      hero.style.setProperty("--nms-mouse-x", "0px");
      hero.style.setProperty("--nms-mouse-y", "0px");
      hero.style.setProperty("--nms-image-scale", "1");
      hero.style.setProperty("--nms-light-opacity", "0.4");
    };

    hero.addEventListener("pointermove", onMove);
    hero.addEventListener("pointerleave", reset);
    hero.addEventListener("pointercancel", reset);

    return () => {
      reset();

      hero.removeEventListener("pointermove", onMove);
      hero.removeEventListener("pointerleave", reset);
      hero.removeEventListener("pointercancel", reset);
    };
  }, []);

  return null;
}
