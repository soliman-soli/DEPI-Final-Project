"use client";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
export function PageTransition({ children }: { children: ReactNode }) {
 const pathname = usePathname();
 const ref = useRef<HTMLDivElement>(null);
 useEffect(() => {
  if (pathname === "/" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const frame = ref.current?.animate([{opacity: .7}, {opacity: 1}], {duration: 260, easing: "ease-out"});
  return () => frame?.cancel();
 }, [pathname]);
 return <div ref={ref} className={pathname === "/" ? "contents" : "nxf-page-transition"}>{children}</div>;
}
