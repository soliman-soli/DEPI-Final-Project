import { randomUUID } from "crypto";
import { getStudioStore } from "@/lib/data/mock-store";
import { listAllPackagesHydrated } from "@/lib/data/studio-repository";
import {
  getSupabaseAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import {
  buildSocialPostEvents,
  inferOutputMode,
} from "@/lib/outbox/helpers";
import type {
  OutboxEventPayload,
  OutboxEventRecord,
  OutputMode,
} from "@/lib/outbox/types";

export async function insertOutboxEvent<T extends OutboxEventPayload>(input: {
  id?: string;
  type: T["type"];
  channel?: string | null;
  thread_id?: string | null;
  package_id?: string | null;
  payload: T;
  simulated?: boolean;
  created_at?: string;
}): Promise<{ source: "supabase" | "demo"; event: OutboxEventRecord<T> }> {
  const record: OutboxEventRecord<T> = {
    id: input.id ?? randomUUID(),
    type: input.type,
    channel: input.channel ?? null,
    thread_id: input.thread_id ?? null,
    package_id: input.package_id ?? null,
    payload: input.payload,
    simulated: input.simulated ?? true,
    created_at: input.created_at ?? new Date().toISOString(),
  };

  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      const { data, error } = await supabase
        .from("outbox_events")
        .insert({
          id: record.id,
          type: record.type,
          channel: record.channel,
          thread_id: record.thread_id,
          package_id: record.package_id,
          payload: record.payload,
          simulated: record.simulated,
          created_at: record.created_at,
        })
        .select("*")
        .single();
      if (!error && data) {
        return { source: "supabase", event: data as OutboxEventRecord<T> };
      }
    } catch {
      // Fallback to in-memory outbox if migration isn't applied yet
    }
  }

  const store = getStudioStore();
  store.outboxEvents = store.outboxEvents ?? [];
  store.outboxEvents.push(record);
  return { source: "demo", event: record };
}

export async function listOutboxEvents(filter?: {
  channel?: string;
  type?: string;
  since?: string;
}): Promise<{
  source: "supabase" | "demo";
  events: OutboxEventRecord[];
  outputMode: OutputMode;
}> {
  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    try {
      let query = supabase
        .from("outbox_events")
        .select("*")
        .order("created_at", { ascending: true })
        .limit(200);
      if (filter?.channel) {
        query = query.eq("channel", filter.channel);
      }
      if (filter?.type) {
        query = query.eq("type", filter.type);
      }
      if (filter?.since) {
        query = query.gt("created_at", filter.since);
      }
      const { data, error } = await query;
      if (!error && data) {
        const events = data as OutboxEventRecord[];
        return {
          source: "supabase",
          events,
          outputMode: inferOutputMode(events),
        };
      }
    } catch {
      // Fallback to memory
    }
  }

  const store = getStudioStore();
  let events = [...(store.outboxEvents ?? [])].sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
  if (filter?.channel) {
    events = events.filter((e) => e.channel === filter.channel);
  }
  if (filter?.type) {
    events = events.filter((e) => e.type === filter.type);
  }
  if (filter?.since) {
    events = events.filter((e) => e.created_at > filter.since!);
  }
  return {
    source: "demo",
    events,
    outputMode: inferOutputMode(store.outboxEvents ?? []),
  };
}

export async function publishApprovedServerPackages(): Promise<{
  source: "supabase" | "demo";
  publishedCount: number;
  events: OutboxEventRecord[];
}> {
  const { source, items } = await listAllPackagesHydrated();
  const createdEvents: OutboxEventRecord[] = [];
  let publishedCount = 0;

  const supabase = getSupabaseAdminClient();
  const isLive = source === "supabase" && Boolean(supabase && isSupabaseServerConfigured());
  const nowIso = new Date().toISOString();

  for (const item of items) {
    if (item.pkg.status !== "approved") continue;
    const namedApproval = item.approvals.find(
      (a) => a.decision === "approved" && a.reviewer_name.trim().length > 0,
    );
    if (!namedApproval) continue;

    const postEvents = buildSocialPostEvents(item, namedApproval.reviewer_name, true);
    if (postEvents.length === 0) continue;

    if (isLive && supabase) {
      for (const evt of postEvents) {
        const { error: pubErr } = await supabase.from("publish_log").insert({
          package_id: item.pkg.id,
          platform: evt.payload.platform,
          published_at: nowIso,
          approved_by: namedApproval.reviewer_name,
        });
        if (pubErr) {
          throw new Error(pubErr.message);
        }
        const inserted = await insertOutboxEvent({
          id: evt.id,
          type: evt.type,
          channel: evt.channel,
          thread_id: evt.thread_id,
          package_id: evt.package_id,
          payload: evt.payload,
          simulated: evt.simulated,
          created_at: evt.created_at,
        });
        createdEvents.push(inserted.event);
      }
      await supabase
        .from("content_packages")
        .update({ status: "published" })
        .eq("id", item.pkg.id);
      await supabase.from("audit_log").insert({
        actor: "Publisher (Simulated)",
        action: "package.published_outbox",
        entity: "publish_log",
        entity_id: item.pkg.id,
        meta: {
          approved_by: namedApproval.reviewer_name,
          platforms: postEvents.map((e) => e.payload.platform),
        },
      });
      publishedCount += 1;
    } else {
      const store = getStudioStore();
      const memPkg = store.packages.find((p) => p.id === item.pkg.id);
      if (memPkg) memPkg.status = "published";
      for (const evt of postEvents) {
        store.publishLogs.push({
          id: randomUUID(),
          package_id: item.pkg.id,
          platform: evt.payload.platform,
          published_at: nowIso,
          approved_by: namedApproval.reviewer_name,
        });
        const inserted = await insertOutboxEvent({
          id: evt.id,
          type: evt.type,
          channel: evt.channel,
          thread_id: evt.thread_id,
          package_id: evt.package_id,
          payload: evt.payload,
          simulated: evt.simulated,
          created_at: evt.created_at,
        });
        createdEvents.push(inserted.event);
      }
      store.auditLogs.unshift({
        id: randomUUID(),
        actor: "Publisher (Simulated)",
        action: "package.published_outbox",
        entity: "publish_log",
        entity_id: item.pkg.id,
        meta: {
          approved_by: namedApproval.reviewer_name,
          platforms: postEvents.map((e) => e.payload.platform),
        },
        at: nowIso,
      });
      publishedCount += 1;
    }
  }

  return {
    source: isLive ? "supabase" : "demo",
    publishedCount,
    events: createdEvents,
  };
}
