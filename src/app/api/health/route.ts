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
] as const;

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

  const supabase = getSupabaseAdminClient();
  if (supabase && supabaseStatus.configured) {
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
  }

  return NextResponse.json({
    ok: supabaseStatus.connected && n8nConfigured,
    env,
    n8nConfigured,
    n8nWebhookMode,
    supabase: supabaseStatus,
  });
}
