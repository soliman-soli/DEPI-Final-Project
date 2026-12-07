"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function StadiumEffects() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname !== "/dashboard") return;

    const dashboard =
      document.querySelector<HTMLElement>(
        ".nexus-dashboard"
      );

    if (!dashboard) return;

    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const pointerPreference = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    );

    if (motionPreference.matches) return;

    const controller = new AbortController();
    const { signal } = controller;

    let frame = 0;

    let hero: HTMLElement | null = null;

    const initialized = new WeakSet<Element>();

    const animatedCounters =
      new Map<HTMLElement, number>();

    const cleanupFunctions: Array<() => void> = [];


    /* ======================================
       ANIMATED COUNTERS
       ====================================== */

    function animateCounter(element: HTMLElement) {
      const original = element.textContent?.trim();

      if (!original) return;

      const match = original.match(/^(\d+)(%)?$/);

      if (!match) return;

      const target = Number(match[1]);
      const suffix = match[2] || "";

      if (!Number.isFinite(target)) return;

      const duration = 1200;
      const startTime = performance.now();

      let lastRendered = original;

      function update(time: number) {
        if (!element.isConnected) {
          animatedCounters.delete(element);
          return;
        }

        // Do not overwrite newly received realtime data.
        if (element.textContent !== lastRendered) {
          animatedCounters.delete(element);
          return;
        }

        const progress = Math.min(
          (time - startTime) / duration,
          1
        );

        const eased =
          1 - Math.pow(1 - progress, 4);

        const current = Math.round(
          target * eased
        );

        lastRendered = `${current}${suffix}`;

        element.textContent = lastRendered;

        if (progress < 1) {
          animatedCounters.set(
            element,
            requestAnimationFrame(update)
          );
        } else {
          animatedCounters.delete(element);
        }
      }

      animatedCounters.set(
        element,
        requestAnimationFrame(update)
      );

      cleanupFunctions.push(() => {
        if (element.textContent === lastRendered) {
          element.textContent = original;
        }
      });
    }


    /* ======================================
       HERO PARTICLES
       ====================================== */

    function createParticles(container: HTMLElement) {
      if (
        container.querySelector(
          ".stadium-particles"
        )
      ) {
        return;
      }

      const particles =
        document.createElement("div");

      particles.className = "stadium-particles";

      particles.setAttribute(
        "aria-hidden",
        "true"
      );

      for (let i = 0; i < 24; i++) {
        const particle =
          document.createElement("span");

        particle.className = "stadium-particle";

        particle.style.setProperty(
          "--particle-x",
          `${Math.random() * 100}%`
        );

        particle.style.setProperty(
          "--particle-y",
          `${Math.random() * 100}%`
        );

        particle.style.setProperty(
          "--particle-size",
          `${1 + Math.random() * 2.5}px`
        );

        particle.style.setProperty(
          "--particle-duration",
          `${8 + Math.random() * 12}s`
        );

        particle.style.setProperty(
          "--particle-delay",
          `${Math.random() * -15}s`
        );

        particles.appendChild(particle);
      }

      container.appendChild(particles);

      cleanupFunctions.push(() => {
        particles.remove();
      });
    }


    /* ======================================
       INTERSECTION OBSERVER — FIXED
       ====================================== */

    const intersectionObserver =
      new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;

            const element =
              entry.target as HTMLElement;

            element.classList.add(
              "nexus-is-visible"
            );

            intersectionObserver.unobserve(
              element
            );

            element
              .querySelectorAll<HTMLElement>(
                ".nexus-overview-value"
              )
              .forEach(animateCounter);
          });
        },
        {
          threshold: 0.12,
        }
      );


    /* ======================================
       ELEMENT INITIALIZATION
       ====================================== */

    function initialize() {
      hero = dashboard!.querySelector<HTMLElement>(
        ".nexus-dashboard-hero"
      );

      if (hero && !initialized.has(hero)) {
        initialized.add(hero);

        createParticles(hero);
      }

      const cards =
        dashboard!.querySelectorAll<HTMLElement>(
          `
          .nexus-overview-card,
          .nexus-dashboard-details > *,
          .nexus-match-banner,
          .nexus-pipeline-card
          `
        );

      cards.forEach((card) => {
        if (initialized.has(card)) return;

        initialized.add(card);

        card.classList.add(
          "nexus-reveal-element"
        );

        intersectionObserver.observe(card);

        cleanupFunctions.push(() => {
          card.classList.remove(
            "nexus-reveal-element",
            "nexus-is-visible"
          );

          card.style.removeProperty("--mouse-x");
          card.style.removeProperty("--mouse-y");
          card.style.removeProperty("--rotate-x");
          card.style.removeProperty("--rotate-y");
        });
      });
    }

    initialize();


    /* ======================================
       MOUSE TRACKING
       ====================================== */

    function handlePointerMove(event: PointerEvent) {
      if (!pointerPreference.matches) return;

      cancelAnimationFrame(frame);

      frame = requestAnimationFrame(() => {
        const target = event.target;

        if (!(target instanceof Element)) return;

        if (hero && hero.contains(target)) {
          const rect =
            hero.getBoundingClientRect();

          const x =
            (event.clientX - rect.left) /
            rect.width;

          const y =
            (event.clientY - rect.top) /
            rect.height;

          hero.style.setProperty(
            "--hero-x",
            `${(x - 0.5) * 18}px`
          );

          hero.style.setProperty(
            "--hero-y",
            `${(y - 0.5) * 12}px`
          );

          hero.style.setProperty(
            "--spotlight-x",
            `${x * 100}%`
          );

          hero.style.setProperty(
            "--spotlight-y",
            `${y * 100}%`
          );
        }

        const card = target.closest<HTMLElement>(
          ".nexus-overview-card"
        );

        if (card) {
          const rect =
            card.getBoundingClientRect();

          const x = event.clientX - rect.left;
          const y = event.clientY - rect.top;

          card.style.setProperty(
            "--mouse-x",
            `${x}px`
          );

          card.style.setProperty(
            "--mouse-y",
            `${y}px`
          );

          card.style.setProperty(
            "--rotate-x",
            `${-(y / rect.height - 0.5) * 6}deg`
          );

          card.style.setProperty(
            "--rotate-y",
            `${(x / rect.width - 0.5) * 6}deg`
          );
        }

        const button =
          target.closest<HTMLElement>(
            ".nexus-hero-actions .stadium-primary-button"
          );

        if (button) {
          const rect =
            button.getBoundingClientRect();

          button.style.setProperty(
            "--magnetic-x",
            `${(event.clientX - rect.left - rect.width / 2) * 0.08}px`
          );

          button.style.setProperty(
            "--magnetic-y",
            `${(event.clientY - rect.top - rect.height / 2) * 0.1}px`
          );
        }
      });
    }


    /* ======================================
       RESET INTERACTIVE STATES
       ====================================== */

    function handlePointerOut(event: PointerEvent) {
      const target = event.target;

      if (!(target instanceof Element)) return;

      const related = event.relatedTarget;

      const card = target.closest<HTMLElement>(
        ".nexus-overview-card"
      );

      if (
        card &&
        (!(related instanceof Node) ||
          !card.contains(related))
      ) {
        card.style.setProperty(
          "--rotate-x",
          "0deg"
        );

        card.style.setProperty(
          "--rotate-y",
          "0deg"
        );
      }

      const button =
        target.closest<HTMLElement>(
          ".nexus-hero-actions .stadium-primary-button"
        );

      if (
        button &&
        (!(related instanceof Node) ||
          !button.contains(related))
      ) {
        button.style.setProperty(
          "--magnetic-x",
          "0px"
        );

        button.style.setProperty(
          "--magnetic-y",
          "0px"
        );
      }

      if (
        hero &&
        hero.contains(target) &&
        (!(related instanceof Node) ||
          !hero.contains(related))
      ) {
        hero.style.setProperty(
          "--hero-x",
          "0px"
        );

        hero.style.setProperty(
          "--hero-y",
          "0px"
        );
      }
    }

    dashboard.addEventListener(
      "pointermove",
      handlePointerMove,
      {
        signal,
        passive: true,
      }
    );

    dashboard.addEventListener(
      "pointerout",
      handlePointerOut,
      {
        signal,
        passive: true,
      }
    );


    /* ======================================
       HANDLE DYNAMIC DASHBOARD CONTENT
       ====================================== */

    const observer = new MutationObserver(
      initialize
    );

    observer.observe(dashboard, {
      childList: true,
      subtree: true,
    });


    /* ======================================
       CLEANUP
       ====================================== */

    return () => {
      controller.abort();

      cancelAnimationFrame(frame);

      observer.disconnect();

      intersectionObserver.disconnect();

      animatedCounters.forEach((id) => {
        cancelAnimationFrame(id);
      });

      animatedCounters.clear();

      cleanupFunctions.forEach((cleanup) => {
        cleanup();
      });
    };

  }, [pathname]);

  return null;
}