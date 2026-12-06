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
import type { AuditLogRecord } from "@/lib/supabase/types";

export default function AuditPage() {
  const { t } = useI18n();
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [actorFilter, setActorFilter] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    updateOnboardingState({ auditVisited: true });
  }, []);

  const loadAudit = useCallback(async () => {
    try {
      if (!isSupabaseBrowserConfigured()) {
        setLogs(
          listClientAuditLogs({
            actor: actorFilter.trim() || undefined,
            entity: entityFilter,
          })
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
      const json = await res.json();
      setLogs(json.items ?? []);
    } catch {
      toast.error("Failed to load audit log");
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
        .join(",")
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
    "publish_log",
    "playbook_chunks",
    "grounded_claims",
    "design_briefs",
    "sponsors",
    "guardrail_tests",
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            {t.audit.title}
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-2)]">
            {t.audit.subtitle}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={exportCsv}
          disabled={logs.length === 0}
        >
          <Download className="h-3.5 w-3.5" />
          <span>{t.common.exportCsv}</span>
        </Button>
      </div>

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
            <select
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              aria-label={t.audit.filterEntity}
              className="flex h-9 rounded-[8px] border border-[var(--border-strong)] bg-[var(--panel)] px-3 text-[13px] text-[var(--text)]"
            >
              {entities.map((ent) => (
                <option key={ent} value={ent}>
                  {ent === "all" ? t.common.all : ent}
                </option>
              ))}
            </select>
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
                  <TableCell className="text-end font-mono text-[12px] tabular-nums text-[var(--text-3)]">
                    {new Date(row.at).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
