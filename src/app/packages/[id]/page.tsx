"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  FileCheck2,
  Palette,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import type { HydratedPackage, Platform } from "@/lib/supabase/types";

const PLATFORM_LIMITS: Record<Platform, number> = {
  x: 280,
  instagram: 2200,
  linkedin: 3000,
};

export default function PackageDetailPage() {
  const params = useParams<{ id: string }>();
  const { t } = useI18n();
  const [data, setData] = useState<HydratedPackage | null>(null);
  const [loading, setLoading] = useState(true);

  const loadPkg = useCallback(async () => {
    try {
      const res = await fetch(`/api/packages/${params.id}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Package not found");
      const json = await res.json();
      setData(json.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load package");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void loadPkg();
  }, [loadPkg]);

  useRealtimeFeed(loadPkg);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-[var(--muted)]">
          {t.common.empty}
        </CardContent>
      </Card>
    );
  }

  const platforms: Platform[] = ["x", "instagram", "linkedin"];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Button asChild variant="ghost" size="sm" className="px-0">
            <Link href={`/matches/${data.match.id}`}>
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              <span>{t.common.back}</span>
            </Link>
          </Button>
          <h1 className="font-display text-3xl uppercase tracking-tight text-[var(--text)]">
            {t.pkg.title}: {data.match.payload.teams.home.tag} vs{" "}
            {data.match.payload.teams.away.tag}
          </h1>
          <p className="font-mono text-xs text-[var(--muted)]">
            {data.match.external_id} • Sponsor: {data.match.payload.sponsor}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <StatusBadge status={data.pkg.status} />
          <Button asChild size="sm">
            <Link href="/approvals">{t.pkg.goToApproval}</Link>
          </Button>
        </div>
      </div>

      {/* Platform Tabs: Bilingual Side-by-Side EN | AR-EG */}
      <Card>
        <CardHeader>
          <CardTitle>{t.pkg.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="x">
            <TabsList>
              {platforms.map((pf) => (
                <TabsTrigger key={pf} value={pf}>
                  {t.pkg.platforms[pf]}
                </TabsTrigger>
              ))}
            </TabsList>

            {platforms.map((pf) => {
              const enVar = data.variants.find(
                (v) => v.platform === pf && v.language === "en"
              );
              const arVar = data.variants.find(
                (v) => v.platform === pf && v.language === "ar-eg"
              );
              const limit = PLATFORM_LIMITS[pf];

              return (
                <TabsContent key={pf} value={pf}>
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {/* English */}
                    <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                          {t.pkg.englishCol}
                        </span>
                        {enVar ? (
                          <Badge
                            variant={enVar.body.length <= limit ? "default" : "danger"}
                          >
                            {enVar.body.length} / {limit} {t.pkg.chars}
                          </Badge>
                        ) : null}
                      </div>
                      <p dir="ltr" className="text-sm leading-relaxed text-[var(--text)]">
                        {enVar?.body ?? t.common.empty}
                      </p>
                    </div>

                    {/* Egyptian Arabic (RTL) */}
                    <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                          {t.pkg.arabicCol}
                        </span>
                        {arVar ? (
                          <Badge
                            variant={arVar.body.length <= limit ? "default" : "danger"}
                          >
                            {arVar.body.length} / {limit} {t.pkg.chars}
                          </Badge>
                        ) : null}
                      </div>
                      <p
                        dir="rtl"
                        className="text-right font-[var(--font-arabic)] text-sm leading-relaxed text-[var(--text)]"
                      >
                        {arVar?.body ?? t.common.empty}
                      </p>
                    </div>
                  </div>
                </TabsContent>
              );
            })}
          </Tabs>
        </CardContent>
      </Card>

      {/* Compliance & Designer Brief */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              {data.compliance?.passed ? (
                <ShieldCheck className="h-5 w-5 text-[var(--primary)]" />
              ) : (
                <ShieldAlert className="h-5 w-5 text-[var(--warning)]" />
              )}
              <CardTitle>{t.pkg.complianceTitle}</CardTitle>
            </div>
            <Badge variant={data.compliance?.passed ? "default" : "warning"}>
              {data.compliance?.passed ? t.pkg.passed : t.pkg.flagged}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {data.compliance ? (
              <>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="text-xs text-[var(--muted)]">
                      {t.pkg.toneScore}
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-[var(--primary)]">
                      {Math.round(Number(data.compliance.tone_score) * 100)}%
                    </div>
                  </div>
                  <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="text-xs text-[var(--muted)]">
                      {t.pkg.bannedFound}
                    </div>
                    <div className="mt-1 font-medium">
                      {data.compliance.banned_found.length === 0
                        ? t.pkg.none
                        : data.compliance.banned_found.join(", ")}
                    </div>
                  </div>
                  <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="text-xs text-[var(--muted)]">
                      {t.pkg.missingDisclaimers}
                    </div>
                    <div className="mt-1 font-medium">
                      {data.compliance.missing_disclaimers.length === 0
                        ? t.pkg.none
                        : data.compliance.missing_disclaimers.join(", ")}
                    </div>
                  </div>
                </div>
                <p className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[var(--muted)]">
                  {data.compliance.notes}
                </p>
              </>
            ) : (
              <p className="text-[var(--muted)]">{t.common.empty}</p>
            )}
          </CardContent>
        </Card>

        {/* Designer Brief */}
        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <Palette className="h-5 w-5 text-[var(--highlight)]" />
            <CardTitle>{t.pkg.briefTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {data.briefs.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">{t.common.empty}</p>
            ) : (
              data.briefs.map((brief) => (
                <div
                  key={brief.id}
                  className="space-y-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-4 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="accent" className="font-mono uppercase">
                      {brief.platform} • {brief.width}×{brief.height}
                    </Badge>
                    <Badge variant={brief.ai_assisted ? "warning" : "default"}>
                      <Sparkles className="h-3 w-3" />
                      {brief.ai_assisted ? t.pkg.yesLabeled : t.pkg.noManual}
                    </Badge>
                  </div>
                  <div>
                    <span className="text-xs text-[var(--muted)]">
                      {t.pkg.assetLicense}:{" "}
                    </span>
                    <span className="font-medium">{brief.asset_license}</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-2.5">
                      <div className="mb-1 text-xs font-semibold text-[var(--muted)]">
                        {t.pkg.layoutSpec}
                      </div>
                      <pre className="overflow-auto font-mono text-[11px]">
                        {JSON.stringify(brief.layout, null, 2)}
                      </pre>
                    </div>
                    <div className="rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-2.5">
                      <div className="mb-1 text-xs font-semibold text-[var(--muted)]">
                        {t.pkg.copyHierarchy}
                      </div>
                      <pre className="overflow-auto font-mono text-[11px]">
                        {JSON.stringify(brief.copy_hierarchy, null, 2)}
                      </pre>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Fact & Stat Grounding Ledger */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <FileCheck2 className="h-5 w-5 text-[var(--primary)]" />
          <CardTitle>{t.pkg.groundingTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t.pkg.claim}</TableHead>
                <TableHead>{t.pkg.sourcePath}</TableHead>
                <TableHead>{t.pkg.verification}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.claims.map((claim) => (
                <TableRow key={claim.id}>
                  <TableCell className="font-medium">{claim.claim}</TableCell>
                  <TableCell className="font-mono text-xs text-[var(--muted)]">
                    {claim.source_path}
                  </TableCell>
                  <TableCell>
                    <Badge variant={claim.verified ? "default" : "danger"}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {claim.verified ? t.pkg.verified : t.pkg.unsupported}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
