import { NextResponse } from "next/server";
import {
  getSupabaseAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { isN8nUrlConfigured, resolveN8nWebhookUrl } from "@/lib/n8n/client";

const TABLES = [
  "matches",
  "content_packages",
  "package_moments",
  "outbox_events",
  "sponsors",
  "playbook_chunks",
  "approvals",
  "audit_log",
  "profiles",
  "pipeline_runs",
] as const;

async function pingN8nHost(webhookUrl: string | null | undefined): Promise<{
  ok: boolean;
  status?: number;
  error?: string;
}> {
  if (!webhookUrl) {
    return { ok: false, error: "N8N_INTAKE_WEBHOOK_URL is not configured" };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const parsed = new URL(webhookUrl);
    const originPing = `${parsed.origin}/healthz`;
    const res = await fetch(originPing, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    // Any HTTP < 500 response from n8n instance proves host reachability; fallback to origin root if /healthz 404s
    if (res.status < 500) {
      return { ok: true, status: res.status };
    }
    return { ok: false, status: res.status, error: `HTTP ${res.status}` };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.name === "AbortError"
          ? "Timeout after 3s"
          : err instanceof Error
            ? err.message
            : "Unreachable",
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  const env = {
    supabaseUrl: Boolean(
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
        !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project-ref")
    ),
    supabaseAnonKey: isSupabaseBrowserConfigured(),
    supabaseServiceRoleKey: Boolean(
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
        !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("your-supabase")
    ),
    n8nIntakeUrl: isN8nUrlConfigured(process.env.N8N_INTAKE_WEBHOOK_URL),
    n8nSharedSecret: Boolean(
      process.env.N8N_SHARED_SECRET &&
        !process.env.N8N_SHARED_SECRET.includes("replace-with")
    ),
  };

  const resolvedN8n = resolveN8nWebhookUrl("match-library");
  const n8nConfigured = Boolean(resolvedN8n);
  const n8nWebhookMode = !resolvedN8n
    ? "none"
    : resolvedN8n.includes("/webhook-test/")
      ? "webhook-test"
      : resolvedN8n.includes("/webhook/")
        ? "webhook"
        : "other";

  const supabaseStatus: {
    configured: boolean;
    connected: boolean;
    tables: Record<
      string,
      { ok: boolean; status?: number; count: number | null; error?: string }
    >;
    bucketMomentImages: { ok: boolean; error?: string };
  } = {
    configured: isSupabaseServerConfigured(),
    connected: false,
    tables: {},
    bucketMomentImages: { ok: false },
  };

  const [n8nPing] = await Promise.all([
    pingN8nHost(resolvedN8n),
    (async () => {
      const supabase = getSupabaseAdminClient();
      if (!supabase || !supabaseStatus.configured) return;

      const results = await Promise.all(
        TABLES.map(async (table) => {
          try {
            const { status, count, error } = await supabase
              .from(table)
              .select("id", { count: "exact" })
              .limit(1);
            return [
              table,
              error
                ? {
                    ok: false,
                    status,
                    count: null,
                    error:
                      [error.code, error.message, error.details, error.hint]
                        .filter(Boolean)
                        .join(" · ") || `HTTP ${status}`,
                  }
                : { ok: true, status, count: count ?? 0 },
            ] as const;
          } catch (err) {
            return [
              table,
              {
                ok: false,
                count: null,
                error: err instanceof Error ? err.message : "Query failed",
              },
            ] as const;
          }
        })
      );

      for (const [table, result] of results) {
        supabaseStatus.tables[table] = result;
      }
      supabaseStatus.connected = results.some(([, r]) => r.ok);

      try {
        const { error } = await supabase.storage.getBucket("moment-images");
        supabaseStatus.bucketMomentImages = error
          ? { ok: false, error: error.message }
          : { ok: true };
      } catch (err) {
        supabaseStatus.bucketMomentImages = {
          ok: false,
          error: err instanceof Error ? err.message : "Bucket check failed",
        };
      }
    })(),
  ]);

  const status: "live" | "degraded" | "offline" =
    supabaseStatus.connected && n8nPing.ok
      ? "live"
      : supabaseStatus.connected || n8nPing.ok
        ? "degraded"
        : "offline";

  return NextResponse.json({
    ok: status === "live",
    status,
    env,
    n8nConfigured,
    n8nWebhookMode,
    n8n: {
      configured: n8nConfigured,
      ok: n8nPing.ok,
      status: n8nPing.status ?? null,
      error: n8nPing.error ?? null,
    },
    supabase: supabaseStatus,
  });
}
