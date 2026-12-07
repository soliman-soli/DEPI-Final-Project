"use client";

import "../nexus-insights.css";
import { motion, useReducedMotion } from "framer-motion";

import { useCallback, useEffect, useState } from "react";
import { Download, Eye, FileBarChart2, Layers, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/studio/empty-state";
import { ErrorState } from "@/components/studio/error-state";
import { PageHeader } from "@/components/studio/page-header";
import { StatusPill } from "@/components/status-badge";
import type { WeeklyReportItem } from "@/lib/supabase/types";

interface SponsorSummary {
  sponsor: string;
  publishedPosts: number;
  complianceRate: number;
  lastProof: string;
}

function buildMinimalPdf(lines: string[]): Blob {
  const esc = (s: string) =>
    s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const textOps = lines
    .map((line, i) => `BT /F1 11 Tf 48 ${740 - i * 18} Td (${esc(line)}) Tj ET`)
    .join("\n");
  const contentStream = `${textOps}\n`;

  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${contentStream.length} >> stream\n${contentStream}endstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];

  let body = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(body.length);
    body += obj;
  }
  const xrefStart = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    body += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return new Blob([body], { type: "application/pdf" });
}

export default function ReportsPage() {
  const { t, lang } = useI18n();
  const reducedMotion = useReducedMotion();
  const tr = (en: string, ar: string) => lang === "ar" ? ar : en;
  const [reports, setReports] = useState<WeeklyReportItem[]>([]);
  const [summary, setSummary] = useState<SponsorSummary[]>([]);
  const [previewItem, setPreviewItem] = useState<WeeklyReportItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/reports", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load weekly reports");
      const json = await res.json();
      setReports(json.reports ?? []);
      setSummary(json.sponsorSummary ?? []);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to load weekly reports";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const downloadProof = (item: WeeklyReportItem) => {
    const blob = buildMinimalPdf([
      "MATCH-DAY STUDIO - WEEKLY SPONSOR DELIVERABLES PROOF",
      `Filename: ${item.filename}`,
      `Period: ${item.week_label}`,
      `Published Posts: ${item.total_posts}`,
      `Sponsors Covered: ${item.sponsors_covered.join(", ")}`,
      "Report summary as recorded by the studio",
      item.summary_markdown,
    ]);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = item.filename;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${item.filename}`);
  };

  return (
    <div className="nexus-insights">
      <section className="nexus-insights-header"><span>NEXUS / SPONSOR INTELLIGENCE</span><PageHeader title={t.reports.title} subtitle={t.reports.subtitle} /></section>

      {errorMsg ? (
        <ErrorState
          message={errorMsg}
          onRetry={() => void loadReports()}
          retryLabel={t.common.retry}
        />
      ) : loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : (
        <>
          <div className="nexus-insights-metrics">
            {[{ label: tr("Weekly reports", "التقارير الأسبوعية"), value: reports.length, Icon: FileBarChart2 }, { label: tr("Reported posts", "المنشورات في التقارير"), value: reports.reduce((sum, r) => sum + r.total_posts, 0), Icon: Layers }, { label: tr("Sponsors covered", "الرعاة"), value: new Set(reports.flatMap(r => r.sponsors_covered)).size, Icon: ShieldCheck }].map(({label,value,Icon}, i) => <motion.div key={label} className="nexus-insights-metric" initial={reducedMotion ? false : {opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay: reducedMotion ? 0 : i * .08}}><Icon size={24}/><strong>{value}</strong><span>{label}</span></motion.div>)}
          </div>
          <section className="nexus-insights-panel">
            <h2>{t.reports.perSponsor}</h2>
            {summary.length === 0 ? <p>{t.common.empty}</p> : <div className="nexus-insights-sponsors">{summary.map((row,i) => {
              const rate = Math.min(100, Math.max(0, row.complianceRate));
              return <motion.article key={row.sponsor} className="nexus-insights-sponsor" initial={reducedMotion ? false : {opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{delay:reducedMotion ? 0 : Math.min(i,6)*.06}}>
                <svg viewBox="0 0 120 120" className="nexus-insights-ring" aria-hidden="true"><circle cx="60" cy="60" r="48" className="nexus-ring-track"/><motion.circle cx="60" cy="60" r="48" className="nexus-ring-value" style={{stroke: rate >= 90 ? "#37E6B0" : "#EAC574"}} transform="rotate(-90 60 60)" initial={reducedMotion ? false : {pathLength:0}} animate={{pathLength:rate/100}} transition={{duration:reducedMotion ? 0 : 1.1}}/><text x="60" y="64" textAnchor="middle" className="nexus-ring-text">{row.complianceRate}%</text></svg>
                <div><h3>{row.sponsor}</h3><p>{row.publishedPosts} {t.reports.deliveredPosts}</p><small>{row.lastProof}</small><StatusPill status={row.complianceRate >= 90 ? "passed" : "changes_requested"} label={`${row.complianceRate}%`}/></div>
                <div className="nexus-insights-progress"><motion.span initial={reducedMotion ? false : {width:0}} animate={{width:`${rate}%`}} transition={{duration:reducedMotion ? 0 : 1}}/></div>
              </motion.article>;
            })}</div>}
          </section>
          <section className="nexus-insights-panel">
            <h2>{t.reports.pdfList}</h2>
            {reports.length === 0 ? <EmptyState icon={<FileBarChart2 size={18}/>} message={t.common.empty}/> : <div className="nexus-insights-reports">{reports.map((rep,i) => <motion.article key={rep.id} className="nexus-insights-report" initial={reducedMotion ? false : {opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:reducedMotion ? 0 : Math.min(i,8)*.05}}>
              <div className="nexus-insights-file"><FileBarChart2 size={26}/></div>
              <div className="nexus-insights-report-body"><Badge variant="outline">{rep.week_label}</Badge><h3>{rep.filename}</h3><p>{rep.sponsors_covered.join(", ")}</p><small>{rep.total_posts} {t.reports.deliveredPosts} · {rep.size_kb} KB</small></div>
              <div className="nexus-insights-actions"><Button variant="ghost" size="sm" onClick={()=>setPreviewItem(rep)}><Eye size={16}/>{t.common.preview}</Button><Button variant="secondary" size="sm" onClick={()=>downloadProof(rep)}><Download size={16}/>{t.common.download}</Button></div>
            </motion.article>)}</div>}
          </section>
        </>
      )}

      <Dialog
        open={Boolean(previewItem)}
        onOpenChange={(open) => !open && setPreviewItem(null)}
      >
        <DialogContent className="nexus-insights-preview">
          <DialogHeader>
            <DialogTitle>{previewItem?.filename}</DialogTitle>
            <DialogDescription>{previewItem?.week_label}</DialogDescription>
          </DialogHeader>
          {previewItem ? (
            <div className="mt-4 space-y-3 text-[13px]">
              <div className="rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3.5 text-[var(--text-2)] whitespace-pre-wrap break-words max-h-[50vh] overflow-auto">
                {previewItem.summary_markdown}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {previewItem.sponsors_covered.map((s) => (
                  <Badge key={s} variant="outline">
                    {s}
                  </Badge>
                ))}
              </div>
              <div className="font-mono text-[11px] text-[var(--text-3)]">
                {previewItem.storage_path}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
