"use client";

import { useEffect, useRef } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import {
  getSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

export const STUDIO_REALTIME_EVENT = "matchday-studio:realtime";

const listeners = new Set<() => void>();
let sharedChannel: RealtimeChannel | null = null;
let channelSeq = 0;

function notifyAllListeners() {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // keep sibling listeners running
    }
  }
}

export function emitStudioRefresh(reason = "local_mutation") {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(STUDIO_REALTIME_EVENT, { detail: { reason, at: Date.now() } })
    );
  }
}

export function useRealtimeFeed(onUpdate: () => void) {
  const callbackRef = useRef(onUpdate);
  callbackRef.current = onUpdate;

  useEffect(() => {
    const stableListener = () => callbackRef.current();
    const handleLocal = () => stableListener();

    window.addEventListener(STUDIO_REALTIME_EVENT, handleLocal);
    listeners.add(stableListener);

    const supabase = getSupabaseBrowserClient();
    if (supabase && isSupabaseBrowserConfigured() && !sharedChannel) {
      try {
        const topic = `studio-realtime-feed-${++channelSeq}`;
        sharedChannel = supabase
          .channel(topic)
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "content_packages" },
            notifyAllListeners
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "package_moments" },
            notifyAllListeners
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "approvals" },
            notifyAllListeners
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "audit_log" },
            notifyAllListeners
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "outbox_events" },
            notifyAllListeners
          )
          .subscribe();
      } catch {
        sharedChannel = null;
      }
    }

    return () => {
      window.removeEventListener(STUDIO_REALTIME_EVENT, handleLocal);
      listeners.delete(stableListener);

      if (listeners.size === 0 && sharedChannel && supabase) {
        const toRemove = sharedChannel;
        sharedChannel = null;
        try {
          void supabase.removeChannel(toRemove);
        } catch {
          // ignore cleanup failure
        }
      }
    };
  }, []);
}
