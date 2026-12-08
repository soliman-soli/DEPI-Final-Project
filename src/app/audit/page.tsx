"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Database, Download, ScrollText, Users } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  listClientAuditLogs,
} from "@/lib/data/demo-persistence";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { KpiCard } from "@/components/studio/kpi-card";
import { PageHeader } from "@/components/studio/page-header";
import { GlideSelect } from "@/components/react-bits/glide-select";
import type { AuditLogRecord } from "@/lib/supabase/types";

function formatRelativeTime(iso: string): string {
  const diffMin = Math.max(
    1,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000),
  );
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.round(diffHr / 24)}d ago`;
}

export default function AuditPage() {
  const { t, lang } = useI18n();
  const tr = (en: string, ar: string) => (lang === "ar" ? ar : en);
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [actorFilter, setActorFilter] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    // audit view ready
  }, []);

  const loadAudit = useCallback(async () => {
    setErrorMsg(null);
    try {
      if (!isSupabaseBrowserConfigured()) {
        setLogs(
          listClientAuditLogs({
            actor: actorFilter.trim() || undefined,
            entity: entityFilter,
          }),
        );
        setLoading(false);
        return;
      }

      const qs = new URLSearchParams();
      if (actorFilter.trim()) qs.set("actor", actorFilter.trim());
      if (entityFilter !== "all") qs.set("entity", entityFilter);

      const res = await fetch(`/api/audit?${qs.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to load audit log");
      const json = await res.json();
      setLogs(json.items ?? []);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load audit log";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [actorFilter, entityFilter]);

  useEffect(() => {
    void loadAudit();
  }, [loadAudit]);

  useRealtimeFeed(loadAudit);

  const exportCsv = () => {
    const header = ["id", "actor", "action", "entity", "entity_id", "at", "meta"];
    const escape = (val: string) => {
      const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(val) ? "'" + val : val;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const rows = logs.map((r) =>
      [
        r.id,
        r.actor,
        r.action,
        r.entity,
        r.entity_id ?? "",
        r.at,
        JSON.stringify(r.meta),
      ]
        .map(escape)
        .join(","),
    );
    const csv = [header.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `matchday-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported audit log CSV");
  };

  const entities = [
    "all",
    "matches",
    "content_packages",
    "package_moments",
    "post_variants",
    "publish_log",
    "outbox_events",
    "playbook_chunks",
    "grounded_claims",
    "design_briefs",
    "sponsors",
    "guardrail_tests",
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={t.audit.title}
        subtitle={t.audit.subtitle}
        actions={
          <Button
            variant="secondary"
            onClick={exportCsv}
            disabled={loading || !!errorMsg || logs.length === 0}
          >
            <Download className="h-4 w-4" />
            <span>{t.common.exportCsv}</span>
          </Button>
        }
      />

      {errorMsg ? (
        <ErrorState message={errorMsg} onRetry={loadAudit} retryLabel={t.common.retry} />
      ) : (
        <>
          {!loading && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <KpiCard
                label={tr("Matching events", "الأحداث المطابقة")}
                value={logs.length}
                icon={<Activity className="h-4 w-4" />}
              />
              <KpiCard
                label={tr("Actors", "الجهات المنفذة")}
                value={new Set(logs.map((r) => r.actor)).size}
                icon={<Users className="h-4 w-4" />}
              />
              <KpiCard
                label={tr("Entity types", "أنواع الكيانات")}
                value={new Set(logs.map((r) => r.entity)).size}
                icon={<Database className="h-4 w-4" />}
              />
            </div>
          )}

          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>{tr("Activity timeline", "سجل النشاط")}</CardTitle>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  value={actorFilter}
                  onChange={(e) => setActorFilter(e.target.value)}
                  placeholder={t.audit.filterActor}
                  aria-label={t.audit.filterActor}
                  className="w-48"
                />
                <div className="w-48">
                  <GlideSelect
                    ariaLabel={t.audit.filterEntity}
                    value={entityFilter}
                    onChange={setEntityFilter}
                    options={entities.map((ent) => ({
                      value: ent,
                      label: ent === "all" ? t.common.all : ent,
                    }))}
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {loading ? (
                <Skeleton className="h-64 w-full" />
              ) : logs.length === 0 ? (
                <EmptyState icon={<ScrollText className="h-4 w-4" />} message={t.common.empty} />
              ) : (
                <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
                  {logs.map((row) => (
                    <details key={row.id} className="group px-4 py-3">
                      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                          <strong className="font-semibold text-[var(--text)]">
                            {row.actor}
                          </strong>
                          <Badge variant="outline">{row.action}</Badge>
                          <span className="font-mono text-[11px] text-[var(--text-2)]">
                            {row.entity}
                          </span>
                        </div>
                        <time
                          dateTime={row.at}
                          title={new Date(row.at).toLocaleString()}
                          className="font-mono text-[11px] text-[var(--text-3)]"
                        >
                          {formatRelativeTime(row.at)}
                        </time>
                      </summary>
                      <div className="mt-3 space-y-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--text-2)]">
                        <div>
                          {t.audit.entityId}:{" "}
                          <span className="font-mono">{row.entity_id ?? "—"}</span>
                        </div>
                        <div className="font-mono text-[11px] text-[var(--text-3)]">
                          {new Date(row.at).toLocaleString()}
                        </div>
                        <pre
                          dir="ltr"
                          className="overflow-x-auto rounded-md border border-[var(--border)] bg-[var(--canvas)] p-2.5 font-mono text-[11px] text-[var(--text)]"
                        >
                          {JSON.stringify(row.meta, null, 2)}
                        </pre>
                      </div>
                    </details>
                  ))}
                </div>
              )}

              <footer className="pt-2 font-mono text-[11px] text-[var(--text-3)]">
                Audit ledger · trg_audit_log_immutable
              </footer>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
