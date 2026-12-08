import type { OutboxEventRecord, OutputMode } from "@/lib/outbox/types";

export function inferOutputMode(events: OutboxEventRecord[]): OutputMode {
  if (events.length === 0) return "portal_only";
  const recent = [...events]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 20);
  const hasSim = recent.some((e) => e.simulated);
  const hasLive = recent.some((e) => !e.simulated);
  if (hasSim && hasLive) return "portal_and_live";
  if (hasLive) return "live_only";
  return "portal_only";
}

export function createOutboxId(prefix = "evt"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
