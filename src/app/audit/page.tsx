"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ScrollText } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import type { AuditLogRecord } from "@/lib/supabase/types";

export default function AuditPage() {
  const { t } = useI18n();
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [actorFilter, setActorFilter] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const loadAudit = useCallback(async () => {
    try {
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

  const entities = [
    "all",
    "matches",
    "content_packages",
    "publish_log",
    "playbook_chunks",
    "grounded_claims",
    "design_briefs",
    "sponsors",
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">
          {t.audit.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{t.audit.subtitle}</p>
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
          <CardTitle className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-[var(--primary)]" />
            <span>audit_log</span>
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
              className="flex h-10 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]"
            >
              {entities.map((ent) => (
                <option key={ent} value={ent}>
                  {ent === "all" ? t.common.all : ent}
                </option>
              ))}
            </select>
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <Skeleton className="h-64 w-full" />
          ) : logs.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--muted)]">
              {t.common.empty}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.audit.actor}</TableHead>
                  <TableHead>{t.audit.action}</TableHead>
                  <TableHead>{t.audit.entity}</TableHead>
                  <TableHead>{t.audit.metadata}</TableHead>
                  <TableHead>{t.audit.timestamp}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-medium">{row.actor}</TableCell>
                    <TableCell>
                      <Badge variant="default" className="font-mono text-xs">
                        {row.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[var(--muted)]">
                      {row.entity}
                    </TableCell>
                    <TableCell className="max-w-xs truncate font-mono text-xs text-[var(--muted)]">
                      {JSON.stringify(row.meta)}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[var(--muted)]">
                      {new Date(row.at).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
