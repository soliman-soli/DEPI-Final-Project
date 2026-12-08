"use client";

import "./reports-studio.css";

import { useCallback, useEffect, useState } from "react";
import { Download, Eye, FileBarChart2, Layers, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { KpiCard } from "@/components/studio/kpi-card";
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
  const tr = (en: string, ar: string) => (lang === "ar" ? ar : en);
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
    <div className="nrp-page space-y-6">

      <section
        className="nrp-hero"

        onPointerMove={(event) => {

          const hero = event.currentTarget;
          const rect = hero.getBoundingClientRect();

          hero.style.setProperty(
            "--nrp-light-x",
            `${event.clientX - rect.left}px`
          );

          hero.style.setProperty(
            "--nrp-light-y",
            `${event.clientY - rect.top}px`
          );

        }}

        onPointerLeave={(event) => {

          event.currentTarget.style.removeProperty(
            "--nrp-light-x"
          );

          event.currentTarget.style.removeProperty(
            "--nrp-light-y"
          );

        }}
      >

        <div
          className="nrp-hero-grid"
          aria-hidden="true"
        />


        <div className="nrp-hero-copy">

          <div className="nrp-eyebrow">

            <FileBarChart2 size={15} />

            NEXUS PERFORMANCE INTELLIGENCE

          </div>


          <h1>

            Reports <span>& Analytics</span>

          </h1>


          <p>

            Explore sponsor deliverables, review
            reporting evidence and access your
            matchday reports.

          </p>


          <div className="nrp-hero-tags">

            <span>

              <ShieldCheck size={14} />

              Sponsor Compliance

            </span>


            <span>

              <FileBarChart2 size={14} />

              Reporting Center

            </span>

          </div>

        </div>


        {/* Decorative visualization only.
            Not derived from actual report data. */}

        <div
          className="nrp-analytics-visual"
          aria-hidden="true"
        >

          <div className="nrp-visual-heading">

            <span>

              REPORTING INTELLIGENCE

            </span>

            <span className="nrp-visual-dot" />

          </div>


          <div className="nrp-chart">

            <div className="nrp-chart-grid" />

            <div className="nrp-bars">

              {[

                35, 52, 44, 68,
                56, 79, 67, 92,

              ].map((height, index) => (

                <span
                  key={index}
                  className="nrp-bar"
                  style={{
                    height: `${height}%`,
                    animationDelay: `${index * 90}ms`,
                  }}
                />

              ))}

            </div>


            <svg
              className="nrp-chart-line"
              viewBox="0 0 400 140"
              preserveAspectRatio="none"
              fill="none"
            >

              <path

                d="
                  M0 115
                  L55 90
                  L110 100
                  L165 65
                  L220 78
                  L275 40
                  L330 53
                  L400 12
                "

                stroke="#76f5cf"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"

              />

              {[
                [0, 115],
                [55, 90],
                [110, 100],
                [165, 65],
                [220, 78],
                [275, 40],
                [330, 53],
                [400, 12],
              ].map(([x, y], index) => (

                <circle
                  key={index}
                  cx={x}
                  cy={y}
                  r="3.5"
                  fill="#76f5cf"
                  style={{
                    animationDelay: `${index * 120}ms`,
                  }}
                />

              ))}

            </svg>

          </div>


          <div className="nrp-visual-footer">

            Decorative analytics visualization

          </div>

        </div>

      </section>


      {/* Reporting capabilities — not fake metrics. */}

      <section className="nrp-capabilities">

        {[
          {
            icon: Layers,
            title: "Report Library",
            description: "Access available studio reports",
            tone: "cyan",
          },

          {
            icon: ShieldCheck,
            title: "Sponsor Evidence",
            description: "Review compliance documentation",
            tone: "green",
          },

          {
            icon: FileBarChart2,
            title: "Report Documents",
            description: "Preview reporting deliverables",
            tone: "violet",
          },

        ].map((item, index) => {

          const Icon = item.icon;

          return (

            <div
              key={item.title}
              className="nrp-capability"
              data-tone={item.tone}
              style={{
                animationDelay: `${index * 90}ms`,
              }}
            >

              <div className="nrp-capability-icon">

                <Icon size={24} />

              </div>

              <div>

                <strong>{item.title}</strong>

                <p>{item.description}</p>

              </div>

              <span className="nrp-capability-index">

                0{index + 1}

              </span>

            </div>

          );

        })}

      </section>


      <PageHeader title={t.reports.title} subtitle={t.reports.subtitle} />

      {errorMsg ? (
        <ErrorState
          message={errorMsg}
          onRetry={() => void loadReports()}
          retryLabel={t.common.retry}
        />
      ) : loading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <KpiCard
              label={tr("Weekly reports", "التقارير الأسبوعية")}
              value={reports.length}
              icon={<FileBarChart2 className="h-4 w-4" />}
            />
            <KpiCard
              label={tr("Reported posts", "المنشورات في التقارير")}
              value={reports.reduce((sum, r) => sum + r.total_posts, 0)}
              icon={<Layers className="h-4 w-4" />}
            />
            <KpiCard
              label={tr("Sponsors covered", "الرعاة")}
              value={new Set(reports.flatMap((r) => r.sponsors_covered)).size}
              icon={<ShieldCheck className="h-4 w-4" />}
            />
          </div>

          <Card className="nrp-card">
            <CardHeader className="nrp-card-header">
              <CardTitle>{t.reports.perSponsor}</CardTitle>
            </CardHeader>
            <CardContent className="nrp-card-content">
              {summary.length === 0 ? (
                <EmptyState icon={<ShieldCheck className="h-4 w-4" />} message={t.common.empty} />
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {summary.map((row) => {
                    const rate = Math.min(100, Math.max(0, row.complianceRate));
                    return (
                      <article
                        key={row.sponsor}
                        className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--elevated)] p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-[var(--text)]">
                              {row.sponsor}
                            </h3>
                            <p className="text-xs text-[var(--text-2)]">
                              {row.publishedPosts} {t.reports.deliveredPosts}
                            </p>
                          </div>
                          <StatusPill
                            status={rate >= 90 ? "passed" : "changes_requested"}
                            label={`${row.complianceRate}%`}
                          />
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                          <div
                            className="h-full rounded-full bg-[var(--primary)]"
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                        <div className="font-mono text-[11px] text-[var(--text-3)]">
                          {row.lastProof}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="nrp-card">
            <CardHeader className="nrp-card-header">
              <CardTitle>{t.reports.pdfList}</CardTitle>
            </CardHeader>
            <CardContent className="nrp-card-content">
              {reports.length === 0 ? (
                <EmptyState icon={<FileBarChart2 className="h-4 w-4" />} message={t.common.empty} />
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {reports.map((rep) => (
                    <article
                      key={rep.id}
                      className="flex flex-wrap items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">{rep.week_label}</Badge>
                          <h3 className="truncate text-sm font-semibold text-[var(--text)]">
                            {rep.filename}
                          </h3>
                        </div>
                        <p className="text-xs text-[var(--text-2)]">
                          {rep.sponsors_covered.join(", ")} · {rep.total_posts} {t.reports.deliveredPosts} · {rep.size_kb} KB
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setPreviewItem(rep)}>
                          <Eye className="h-3.5 w-3.5" />
                          <span>{t.common.preview}</span>
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => downloadProof(rep)}>
                          <Download className="h-3.5 w-3.5" />
                          <span>{t.common.download}</span>
                        </Button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Dialog open={Boolean(previewItem)} onOpenChange={(open) => !open && setPreviewItem(null)}>
        <DialogContent className="nrp-dialog max-w-lg">
          <DialogHeader>
            <DialogTitle>{previewItem?.filename}</DialogTitle>
            <DialogDescription>{previewItem?.week_label}</DialogDescription>
          </DialogHeader>
          {previewItem ? (
            <div className="mt-4 space-y-3 text-[13px]">
              <div className="max-h-[50vh] overflow-auto whitespace-pre-wrap break-words rounded-md border border-[var(--border)] bg-[var(--canvas)] p-3.5 text-[var(--text-2)]">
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
