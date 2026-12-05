"use client";

import React, { useEffect, useState } from "react";
import { Download, Eye, FileBarChart2, FileText } from "lucide-react";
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
import type { WeeklyReportItem } from "@/lib/supabase/types";

interface SponsorSummary {
  sponsor: string;
  publishedPosts: number;
  complianceRate: number;
  lastProof: string;
}

export default function ReportsPage() {
  const { t } = useI18n();
  const [reports, setReports] = useState<WeeklyReportItem[]>([]);
  const [summary, setSummary] = useState<SponsorSummary[]>([]);
  const [previewItem, setPreviewItem] = useState<WeeklyReportItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch("/api/reports", { cache: "no-store" });
        const json = await res.json();
        setReports(json.reports ?? []);
        setSummary(json.sponsorSummary ?? []);
      } catch {
        toast.error("Failed to load weekly reports");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const downloadProof = (item: WeeklyReportItem) => {
    const content = [
      `MATCH-DAY STUDIO — WEEKLY SPONSOR DELIVERABLES PROOF`,
      `Report: ${item.filename}`,
      `Period: ${item.week_label}`,
      `Published Posts: ${item.total_posts}`,
      `Sponsors: ${item.sponsors_covered.join(", ")}`,
      ``,
      item.summary_markdown,
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = item.filename.replace(".pdf", "-summary.txt");
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Downloaded proof summary for ${item.week_label}`);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl uppercase tracking-tight text-[var(--text)] sm:text-4xl">
          {t.reports.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{t.reports.subtitle}</p>
      </div>

      {/* Per-Sponsor Delivery Summary */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <FileBarChart2 className="h-5 w-5 text-[var(--primary)]" />
          <CardTitle>{t.reports.perSponsor}</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t.playbook.sponsorName}</TableHead>
                  <TableHead>{t.reports.deliveredPosts}</TableHead>
                  <TableHead>{t.reports.complianceRate}</TableHead>
                  <TableHead>{t.reports.lastProof}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.map((row) => (
                  <TableRow key={row.sponsor}>
                    <TableCell className="font-semibold">{row.sponsor}</TableCell>
                    <TableCell className="font-mono">{row.publishedPosts}</TableCell>
                    <TableCell>
                      <Badge variant="default">{row.complianceRate}%</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-[var(--muted)]">
                      {row.lastProof}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Proof PDFs List */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <FileText className="h-5 w-5 text-[var(--accent)]" />
          <CardTitle>{t.reports.pdfList}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-[var(--text)]">
                      {rep.filename}
                    </span>
                    <Badge variant="accent">{rep.week_label}</Badge>
                  </div>
                  <div className="text-xs text-[var(--muted)]">
                    {rep.total_posts} posts • {rep.size_kb} KB •{" "}
                    {rep.sponsors_covered.join(", ")}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewItem(rep)}
                  >
                    <Eye className="h-4 w-4" />
                    <span>{t.common.preview}</span>
                  </Button>
                  <Button size="sm" onClick={() => downloadProof(rep)}>
                    <Download className="h-4 w-4" />
                    <span>{t.common.download}</span>
                  </Button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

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
            <div className="mt-4 space-y-3 text-sm">
              <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-4">
                <p className="leading-relaxed">{previewItem.summary_markdown}</p>
              </div>
              <div className="font-mono text-xs text-[var(--muted)]">
                Storage Path: {previewItem.storage_path}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
