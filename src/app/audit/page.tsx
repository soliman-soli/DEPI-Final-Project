"use client";

import "../nexus-insights.css";
import { motion, useReducedMotion } from "framer-motion";

import { useCallback, useEffect, useState } from "react";
import { Download, ScrollText, Activity, Users, Database } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  listClientAuditLogs,
  updateOnboardingState,
} from "@/lib/data/demo-persistence";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  const { t, lang } = useI18n();
  const reducedMotion = useReducedMotion();
  const tr = (en: string, ar: string) => lang === "ar" ? ar : en;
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
    "post_variants",
    "publish_log",
    "playbook_chunks",
    "grounded_claims",
    "design_briefs",
    "sponsors",
    "guardrail_tests",
  ];

  return (
    <div className="nexus-insights">
      <section className="nexus-insights-header"><span>NEXUS / ACTIVITY LEDGER</span><PageHeader title={t.audit.title} subtitle={t.audit.subtitle} actions={<Button variant="secondary" onClick={exportCsv} disabled={loading || !!errorMsg || logs.length === 0}><Download size={16}/>{t.common.exportCsv}</Button>}/></section>
      {errorMsg ? <ErrorState message={errorMsg} onRetry={loadAudit} retryLabel={t.common.retry}/> : <>
        {!loading && <div className="nexus-insights-metrics">{[{label:tr("Matching events","الأحداث المطابقة"),value:logs.length,Icon:Activity},{label:tr("Actors","الجهات المنفذة"),value:new Set(logs.map(r=>r.actor)).size,Icon:Users},{label:tr("Entity types","أنواع الكيانات"),value:new Set(logs.map(r=>r.entity)).size,Icon:Database}].map(({label,value,Icon},i)=><motion.div key={label} className="nexus-insights-metric" initial={reducedMotion?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:reducedMotion?0:i*.08}}><Icon size={24}/><strong>{value}</strong><span>{label}</span></motion.div>)}</div>}
        <section className="nexus-insights-panel">
          <div className="nexus-insights-toolbar"><h2>{tr("Activity timeline","سجل النشاط")}</h2><Input value={actorFilter} onChange={e=>setActorFilter(e.target.value)} placeholder={t.audit.filterActor} aria-label={t.audit.filterActor}/><div className="nexus-insights-select"><GlideSelect ariaLabel={t.audit.filterEntity} value={entityFilter} onChange={setEntityFilter} options={entities.map(ent=>({value:ent,label:ent==="all"?t.common.all:ent}))}/></div></div>
          {loading ? <Skeleton className="h-64 w-full"/> : logs.length===0 ? <EmptyState icon={<ScrollText size={18}/>} message={t.common.empty}/> : <div className="nexus-audit-timeline">{logs.map((row,i)=><motion.article key={row.id} className="nexus-audit-event" initial={reducedMotion?false:{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:reducedMotion?0:Math.min(i,10)*.035}}><div className="nexus-audit-dot"><Activity size={15}/></div><details><summary><div className="nexus-audit-main"><strong>{row.actor}</strong><Badge variant="outline">{row.action}</Badge><span>{row.entity}</span></div><time dateTime={row.at} title={new Date(row.at).toLocaleString()}>{formatRelativeTime(row.at)}</time></summary><div className="nexus-audit-detail"><p>{t.audit.entityId}: {row.entity_id ?? "—"}</p><p>{new Date(row.at).toLocaleString()}</p><pre dir="ltr">{JSON.stringify(row.meta,null,2)}</pre></div></details></motion.article>)}</div>}
          <footer className="nexus-insights-ledger-note">Audit ledger · trg_audit_log_immutable</footer>
        </section>
      </>}
    </div>
  );
}
