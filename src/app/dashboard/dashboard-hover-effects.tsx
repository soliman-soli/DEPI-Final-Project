
"use client";

import { useEffect } from "react";
import { useReducedMotion } from "framer-motion";

import "./dashboard-hover-effects.css";

export default function DashboardHoverEffects() {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion !== false) return;

    const finePointer = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    );

    if (!finePointer.matches) return;

    const hero =
      document.querySelector<HTMLElement>(
        ".nxd-dashboard .nxd-hero"
      );

    if (!hero) return;

    let frame = 0;

    let currentX = 0;
    let currentY = 0;

    let targetX = 0;
    let targetY = 0;

    let currentScale = 1;
    let targetScale = 1;

    let currentLightX = 50;
    let currentLightY = 50;

    let targetLightX = 50;
    let targetLightY = 50;

    let currentOpacity = 0;
    let targetOpacity = 0;

    function animate() {
      if (!hero) return;

      const easing = 0.085;

      currentX +=
        (targetX - currentX) * easing;

      currentY +=
        (targetY - currentY) * easing;

      currentScale +=
        (targetScale - currentScale) * easing;

      currentLightX +=
        (targetLightX - currentLightX) * easing;

      currentLightY +=
        (targetLightY - currentLightY) * easing;

      currentOpacity +=
        (targetOpacity - currentOpacity) * easing;


      hero.style.setProperty(
        "--nxd-parallax-x",
        `${currentX.toFixed(3)}px`
      );

      hero.style.setProperty(
        "--nxd-parallax-y",
        `${currentY.toFixed(3)}px`
      );

      hero.style.setProperty(
        "--nxd-parallax-scale",
        currentScale.toFixed(4)
      );

      hero.style.setProperty(
        "--nxd-spotlight-x",
        `${currentLightX.toFixed(2)}%`
      );

      hero.style.setProperty(
        "--nxd-spotlight-y",
        `${currentLightY.toFixed(2)}%`
      );

      hero.style.setProperty(
        "--nxd-spotlight-opacity",
        currentOpacity.toFixed(3)
      );

      hero.style.setProperty(
        "--nxd-content-x",
        `${(-currentX * 0.25).toFixed(3)}px`
      );

      hero.style.setProperty(
        "--nxd-content-y",
        `${(-currentY * 0.25).toFixed(3)}px`
      );


      const moving =
        Math.abs(targetX - currentX) > 0.02 ||
        Math.abs(targetY - currentY) > 0.02 ||
        Math.abs(targetScale - currentScale) > 0.001 ||
        Math.abs(targetLightX - currentLightX) > 0.03 ||
        Math.abs(targetLightY - currentLightY) > 0.03 ||
        Math.abs(targetOpacity - currentOpacity) > 0.001;

      if (moving) {
        frame = window.requestAnimationFrame(animate);
      } else {
        frame = 0;
      }
    }


    function startAnimation() {
      if (!frame) {
        frame = window.requestAnimationFrame(animate);
      }
    }


    function handlePointerMove(event: PointerEvent) {
      if (!hero || event.pointerType === "touch") return;

      const rect = hero.getBoundingClientRect();

      if (!rect.width || !rect.height) return;

      const x = Math.max(
        0,
        Math.min(
          1,
          (event.clientX - rect.left) / rect.width
        )
      );

      const y = Math.max(
        0,
        Math.min(
          1,
          (event.clientY - rect.top) / rect.height
        )
      );

      targetX = (x - 0.5) * -32;

      targetY = (y - 0.5) * -22;

      targetScale = 1.07;

      targetLightX = x * 100;

      targetLightY = y * 100;

      targetOpacity = 1;

      startAnimation();
    }


    function handlePointerLeave() {
      targetX = 0;

      targetY = 0;

      targetScale = 1;

      targetLightX = 50;

      targetLightY = 50;

      targetOpacity = 0;

      startAnimation();
    }


    hero.setAttribute(
      "data-hover-effects",
      "enabled"
    );

    hero.addEventListener(
      "pointermove",
      handlePointerMove
    );

    hero.addEventListener(
      "pointerleave",
      handlePointerLeave
    );

    hero.addEventListener(
      "pointercancel",
      handlePointerLeave
    );


    return () => {
      window.cancelAnimationFrame(frame);

      hero.removeEventListener(
        "pointermove",
        handlePointerMove
      );

      hero.removeEventListener(
        "pointerleave",
        handlePointerLeave
      );

      hero.removeEventListener(
        "pointercancel",
        handlePointerLeave
      );

      hero.removeAttribute("data-hover-effects");

      const properties = [
        "--nxd-parallax-x",
        "--nxd-parallax-y",
        "--nxd-parallax-scale",
        "--nxd-spotlight-x",
        "--nxd-spotlight-y",
        "--nxd-spotlight-opacity",
        "--nxd-content-x",
        "--nxd-content-y",
      ];

      properties.forEach((property) => {
        hero.style.removeProperty(property);
      });
    };

  }, [reducedMotion]);

  return null;
}
