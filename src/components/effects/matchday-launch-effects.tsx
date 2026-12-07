"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const SCROLL_DURATION = 950;
const SCROLL_OFFSET = 140;
const HEADER_OFFSET = 90;

function easeInOutCubic(value: number) {
  return value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
}

function getScrollContainer(element: HTMLElement) {
  let parent = element.parentElement;

  while (
    parent &&
    parent !== document.body &&
    parent !== document.documentElement
  ) {
    const style = window.getComputedStyle(parent);

    const canScroll =
      /(auto|scroll)/.test(style.overflowY) &&
      parent.scrollHeight > parent.clientHeight;

    if (canScroll) {
      return parent;
    }

    parent = parent.parentElement;
  }

  return null;
}

export function MatchdayLaunchEffects() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname !== "/run-demo") return;

    const controller = new AbortController();
    const { signal } = controller;

    const motionPreference = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    let previousRunning = false;
    let scrollFrame = 0;
    let hasScrolled = false;

    let currentNetwork: HTMLElement | null = null;
    let currentButton: HTMLButtonElement | null = null;
    let currentIntake: HTMLElement | null = null;

    /* ==========================================
       FIND WORKFLOW ELEMENTS
       ========================================== */

    function findElements() {
      const network =
        document.querySelector<HTMLElement>(
          ".tactical-network"
        );

      if (!network) return null;

      const cards =
        document.querySelectorAll<HTMLElement>(
          "main .stadium-glass-card"
        );

      let intake: HTMLElement | undefined;

      for (const card of cards) {
        if (
          card.textContent?.includes(
            "Verified Match Intake"
          )
        ) {
          intake = card;
          break;
        }
      }

      const button =
        intake?.querySelector<HTMLButtonElement>(
          "button.min-h-11"
        );

      if (!intake || !button) {
        return null;
      }

      return {
        network,
        intake,
        button,
      };
    }

    /* ==========================================
       CANCEL CAMERA MOVEMENT
       ========================================== */

    function cancelScroll() {
      cancelAnimationFrame(scrollFrame);
      scrollFrame = 0;
    }

    /* ==========================================
       CINEMATIC CAMERA SCROLL
       ========================================== */

    function scrollToNetwork(network: HTMLElement) {
      if (hasScrolled) return;

      hasScrolled = true;

      cancelScroll();

      const container = getScrollContainer(network);

      const startPosition = container
        ? container.scrollTop
        : window.scrollY;

      const networkRect =
        network.getBoundingClientRect();

      const containerTop = container
        ? container.getBoundingClientRect().top
        : 0;

      const maxScroll = container
        ? container.scrollHeight -
          container.clientHeight
        : Math.max(
            0,
            document.documentElement.scrollHeight -
              window.innerHeight
          );

      const targetPosition = Math.max(
        0,
        Math.min(
          maxScroll,
          startPosition +
            networkRect.top -
            containerTop -
            HEADER_OFFSET +
            SCROLL_OFFSET
        )
      );

      const distance =
        targetPosition - startPosition;

      function setScrollPosition(position: number) {
        if (container) {
          container.scrollTo({
            top: position,
            behavior: "instant",
          });
        } else {
          window.scrollTo({
            top: position,
            behavior: "instant",
          });
        }
      }

      if (motionPreference.matches) {
        setScrollPosition(targetPosition);
        return;
      }

      const startTime = performance.now();

      function animateScroll(time: number) {
        const elapsed = time - startTime;

        const progress = Math.min(
          elapsed / SCROLL_DURATION,
          1
        );

        const eased =
          easeInOutCubic(progress);

        setScrollPosition(
          startPosition + distance * eased
        );

        if (progress < 1) {
          scrollFrame =
            requestAnimationFrame(animateScroll);
        } else {
          scrollFrame = 0;
        }
      }

      scrollFrame =
        requestAnimationFrame(animateScroll);
    }

    /* ==========================================
       RESET NETWORK
       ========================================== */

    function resetNetwork(network: HTMLElement) {
      network.classList.remove(
        "nexus-launch-running",
        "nexus-launch-enter",
        "nexus-launch-settled"
      );
    }

    /* ==========================================
       SYNCHRONIZE EXECUTION STATE
       ========================================== */

    function synchronize() {
      const elements = findElements();

      if (!elements) return;

      const {
        network,
        intake,
        button,
      } = elements;

      currentNetwork = network;
      currentButton = button;
      currentIntake = intake;

      intake.classList.add(
        "nexus-match-intake"
      );

      button.classList.add(
        "nexus-launch-button"
      );

      network.classList.add(
        "nexus-launch-network"
      );

      const isRunning = button.disabled;

      /* REQUEST STARTED */

      if (isRunning && !previousRunning) {
        previousRunning = true;

        resetNetwork(network);

        network.classList.add(
          "nexus-launch-running",
          "nexus-launch-enter"
        );

        button.classList.add(
          "nexus-launch-button-running"
        );

        scrollToNetwork(network);

        return;
      }

      /* REQUEST FINISHED */

      if (!isRunning && previousRunning) {
        previousRunning = false;

        network.classList.remove(
          "nexus-launch-running",
          "nexus-launch-enter"
        );

        network.classList.add(
          "nexus-launch-settled"
        );

        button.classList.remove(
          "nexus-launch-button-running"
        );

        hasScrolled = false;
      }
    }

    /* ==========================================
       RUN BUTTON CLICK
       ========================================== */

    function handleClick(event: MouseEvent) {
      const target = event.target;

      if (!(target instanceof Element)) {
        return;
      }

      const elements = findElements();

      if (!elements) return;

      const clickedButton =
        target.closest("button");

      if (
        clickedButton !== elements.button ||
        elements.button.disabled
      ) {
        return;
      }

      hasScrolled = false;

      // Scroll once, when React reports that
      // the actual request has started.
    }

    /* ==========================================
       MANUAL SCROLL INTERRUPTION
       ========================================== */

    function handleManualScroll() {
      if (scrollFrame !== 0) {
        cancelScroll();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      const scrollKeys = [
        "ArrowUp",
        "ArrowDown",
        "PageUp",
        "PageDown",
        "Home",
        "End",
        " ",
      ];

      if (scrollKeys.includes(event.key)) {
        handleManualScroll();
      }
    }

    document.addEventListener(
      "click",
      handleClick,
      {
        signal,
        capture: true,
      }
    );

    window.addEventListener(
      "wheel",
      handleManualScroll,
      {
        signal,
        passive: true,
      }
    );

    window.addEventListener(
      "touchstart",
      handleManualScroll,
      {
        signal,
        passive: true,
      }
    );

    window.addEventListener(
      "keydown",
      handleKeyDown,
      { signal }
    );

    /* ==========================================
       WATCH REACT EXECUTION STATE
       ========================================== */

    const observer = new MutationObserver(
      synchronize
    );

    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["disabled"],
    });

    synchronize();

    /* ==========================================
       CLEANUP
       ========================================== */

    return () => {
      controller.abort();

      observer.disconnect();

      cancelScroll();

      if (currentNetwork) {
        resetNetwork(currentNetwork);

        currentNetwork.classList.remove(
          "nexus-launch-network"
        );
      }

      currentButton?.classList.remove(
        "nexus-launch-button",
        "nexus-launch-button-running"
      );

      currentIntake?.classList.remove(
        "nexus-match-intake"
      );
    };
  }, [pathname]);

  return null;
}