import { randomUUID } from "crypto";
import { getStudioStore } from "@/lib/data/mock-store";
import {
  getSupabaseAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { inferOutputMode } from "@/lib/outbox/helpers";
import type {
  OutboxEventPayload,
  OutboxEventRecord,
  OutputMode,
} from "@/lib/outbox/types";

export async function insertOutboxEvent<T extends OutboxEventPayload>(input: {
  id?: string;
  type: T["type"];
  thread_id?: string | null;
  package_id?: string | null;
  payload: T;
  simulated?: boolean;
  created_at?: string;
}): Promise<{ source: "supabase" | "demo"; event: OutboxEventRecord<T> }> {
  const record: OutboxEventRecord<T> = {
    id: input.id ?? randomUUID(),
    type: input.type,
    thread_id: input.thread_id ?? null,
    package_id: input.package_id ?? null,
    payload: input.payload,
    simulated: input.simulated ?? true,
    created_at: input.created_at ?? new Date().toISOString(),
  };

  const supabase = getSupabaseAdminClient();
  if (supabase && isSupabaseServerConfigured()) {
    const { data, error } = await supabase
      .from("outbox_events")
      .insert({
        id: record.id,
        type: record.type,
        thread_id: record.thread_id,
        package_id: record.package_id,
        payload: record.payload,
        simulated: record.simulated,
        created_at: record.created_at,
      })
      .select("*")
      .single();
    if (error) {
      throw new Error(error.message);
    }
    if (data) {
      return { source: "supabase", event: data as OutboxEventRecord<T> };
    }
  }

  const store = getStudioStore();
  store.outboxEvents = store.outboxEvents ?? [];
  store.outboxEvents.push(record);
  return { source: "demo", event: record };
}

export async function listOutboxEvents(filter?: {
  type?: string;
  thread_id?: string;
  package_id?: string;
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
        .limit(300);
      if (filter?.type) {
        query = query.eq("type", filter.type);
      }
      if (filter?.thread_id) {
        query = query.eq("thread_id", filter.thread_id);
      }
      if (filter?.package_id) {
        query = query.eq("package_id", filter.package_id);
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
      // Fallback
    }
  }

  const store = getStudioStore();
  let events = [...(store.outboxEvents ?? [])].sort((a, b) =>
    a.created_at.localeCompare(b.created_at),
  );
  if (filter?.type) {
    events = events.filter((e) => e.type === filter.type);
  }
  if (filter?.thread_id) {
    events = events.filter((e) => e.thread_id === filter.thread_id);
  }
  if (filter?.package_id) {
    events = events.filter((e) => e.package_id === filter.package_id);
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
