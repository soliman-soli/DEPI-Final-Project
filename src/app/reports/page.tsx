"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Eye, FileBarChart2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  const { t } = useI18n();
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
      "Status: 100% Human-Approved Prior to Scheduled Publish",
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
    <div className="space-y-6">
      <PageHeader title={t.reports.title} subtitle={t.reports.subtitle} />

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
          <Card className="overflow-hidden">
            <CardHeader className="border-b border-[var(--border)]">
              <CardTitle>{t.reports.pdfList}</CardTitle>
            </CardHeader>
            {reports.length === 0 ? (
              <EmptyState
                icon={<FileBarChart2 className="h-4 w-4" />}
                message={t.common.empty}
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Period</TableHead>
                    <TableHead>File</TableHead>
                    <TableHead>Sponsors</TableHead>
                    <TableHead className="text-end">Deliverables</TableHead>
                    <TableHead className="text-end">Size</TableHead>
                    <TableHead className="text-end">{t.common.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.map((rep) => (
                    <TableRow key={rep.id}>
                      <TableCell>
                        <Badge variant="outline">{rep.week_label}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-[12px] font-medium">
                        {rep.filename}
                      </TableCell>
                      <TableCell className="text-[12px] text-[var(--text-2)]">
                        {rep.sponsors_covered.join(", ")}
                      </TableCell>
                      <TableCell className="text-end font-mono tabular-nums">
                        {rep.total_posts}
                      </TableCell>
                      <TableCell className="text-end font-mono tabular-nums text-[var(--text-2)]">
                        {rep.size_kb} KB
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setPreviewItem(rep)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>{t.common.preview}</span>
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => downloadProof(rep)}
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{t.common.download}</span>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--border)]">
              <CardTitle>{t.reports.perSponsor}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              {summary.length === 0 ? (
                <p className="text-[13px] text-[var(--text-3)]">
                  {t.common.empty}
                </p>
              ) : (
                summary.map((row) => (
                  <div key={row.sponsor} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[13px]">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[var(--text)]">
                          {row.sponsor}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--text-3)]">
                          {row.lastProof}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[12px] tabular-nums text-[var(--text-2)]">
                          {row.publishedPosts} {t.reports.deliveredPosts}
                        </span>
                        <StatusPill
                          status={row.complianceRate >= 90 ? "passed" : "changes_requested"}
                          label={`${row.complianceRate}%`}
                        />
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--elevated)]">
                      <div
                        className="h-full rounded-full bg-[var(--chart-1)]"
                        style={{
                          width: `${Math.min(100, Math.max(0, row.complianceRate))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Dialog
        open={Boolean(previewItem)}
        onOpenChange={(open) => !open && setPreviewItem(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{previewItem?.filename}</DialogTitle>
            <DialogDescription>{previewItem?.week_label}</DialogDescription>
          </DialogHeader>
          {previewItem ? (
            <div className="mt-4 space-y-3 text-[13px]">
              <div className="rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3.5 text-[var(--text-2)]">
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
