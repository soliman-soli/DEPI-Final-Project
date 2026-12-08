"use client";

import { useEffect } from "react";
import {
  getSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

export const STUDIO_REALTIME_EVENT = "matchday-studio:realtime";

export function emitStudioRefresh(reason = "local_mutation") {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(STUDIO_REALTIME_EVENT, { detail: { reason, at: Date.now() } })
    );
  }
}

export function useRealtimeFeed(onUpdate: () => void) {
  useEffect(() => {
    const handleLocal = () => onUpdate();
    window.addEventListener(STUDIO_REALTIME_EVENT, handleLocal);

    const supabase = getSupabaseBrowserClient();
    if (!supabase || !isSupabaseBrowserConfigured()) {
      return () => {
        window.removeEventListener(STUDIO_REALTIME_EVENT, handleLocal);
      };
    }

    const channel = supabase
      .channel("studio-realtime-feed")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "content_packages" },
        () => onUpdate()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "package_moments" },
        () => onUpdate()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "approvals" },
        () => onUpdate()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "audit_log" },
        () => onUpdate()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "outbox_events" },
        () => onUpdate()
      )
      .subscribe();

    return () => {
      window.removeEventListener(STUDIO_REALTIME_EVENT, handleLocal);
      supabase.removeChannel(channel);
    };
  }, [onUpdate]);
}
