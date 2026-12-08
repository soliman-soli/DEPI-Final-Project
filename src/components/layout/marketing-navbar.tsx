"use client";

import {
  useEffect,
  useRef,
  type ReactNode,
} from "react";

import "./marketing-navbar.css";

export default function MarketingNavbar({
  children,
}: {
  children: ReactNode;
}) {
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const header = headerRef.current;

    if (!header) return;

    const updateNavbar = () => {
      header.classList.toggle(
        "is-scrolled",
        window.scrollY > 40
      );
    };

    updateNavbar();

    window.addEventListener(
      "scroll",
      updateNavbar,
      { passive: true }
    );

    return () => {
      window.removeEventListener(
        "scroll",
        updateNavbar
      );
    };
  }, []);

  return (
    <header
      ref={headerRef}
      className="nexus-marketing-navbar"
    >
      {children}
    </header>
  );
}