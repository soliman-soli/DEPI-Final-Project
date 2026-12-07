"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  listClientAuditLogs,
  updateOnboardingState,
} from "@/lib/data/demo-persistence";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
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
  const { t } = useI18n();
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [actorFilter, setActorFilter] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    updateOnboardingState({ auditVisited: true });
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
    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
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
    "post_variants",
    "publish_log",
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
            size="sm"
            onClick={exportCsv}
            disabled={logs.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.common.exportCsv}</span>
          </Button>
        }
      />

      {errorMsg ? (
        <ErrorState
          message={errorMsg}
          onRetry={() => void loadAudit()}
          retryLabel={t.common.retry}
        />
      ) : (
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 border-b border-[var(--border)]">
            <CardTitle className="font-mono text-[13px] text-[var(--text-2)]">
              audit_log ({logs.length})
            </CardTitle>

            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={actorFilter}
                onChange={(e) => setActorFilter(e.target.value)}
                placeholder={t.audit.filterActor}
                className="w-56"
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

          {loading ? (
            <div className="p-4">
              <Skeleton className="h-64 w-full" />
            </div>
          ) : logs.length === 0 ? (
            <EmptyState
              icon={<ScrollText className="h-4 w-4" />}
              message={t.common.empty}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.audit.actor}</TableHead>
                  <TableHead>{t.audit.action}</TableHead>
                  <TableHead>{t.audit.entity}</TableHead>
                  <TableHead>{t.audit.entityId}</TableHead>
                  <TableHead className="text-end">{t.audit.timestamp}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.actor}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="font-mono text-[11px]">
                        {row.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-[12px] text-[var(--text-2)]">
                      {row.entity}
                    </TableCell>
                    <TableCell className="font-mono text-[12px] text-[var(--text-3)]">
                      {row.entity_id ? `${row.entity_id.slice(0, 12)}...` : "—"}
                    </TableCell>
                    <TableCell
                      title={new Date(row.at).toLocaleString()}
                      className="text-end font-mono text-[12px] tabular-nums text-[var(--text-3)]"
                    >
                      {formatRelativeTime(row.at)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--canvas)] px-4 py-2.5 text-[11px] text-[var(--text-3)]">
            <span className="font-mono">
              Audit ledger append-only · trg_audit_log_immutable
            </span>
          </div>
        </Card>
      )}
    </div>
  );
}
