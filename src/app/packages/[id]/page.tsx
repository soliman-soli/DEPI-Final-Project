"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Package } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import {
  getClientDemoStore,
  hydrateClientPackage,
} from "@/lib/data/demo-persistence";
import { cn } from "@/lib/utils";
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
import { EmptyState } from "@/components/studio/empty-state";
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
      if (!isSupabaseBrowserConfigured()) {
        const local = hydrateClientPackage(getClientDemoStore(), params.id);
        if (local) {
          setData(local);
          setLoading(false);
          return;
        }
      }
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
      </div>
    );
  }

  if (!data) {
    return (
      <EmptyState
        icon={<Package className="h-4 w-4" />}
        message={t.common.empty}
      />
    );
  }

  const platforms: Platform[] = ["x", "instagram", "linkedin"];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Button asChild variant="ghost" size="sm" className="px-2">
            <Link href={`/matches/${data.match.id}`}>
              <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
              <span>{t.common.back}</span>
            </Link>
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            {t.pkg.title}: {data.match.payload.teams.home.tag} vs{" "}
            {data.match.payload.teams.away.tag}
          </h1>
          <p className="font-mono text-[12px] text-[var(--text-3)]">
            {data.match.external_id} · {data.match.payload.sponsor}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <StatusBadge status={data.pkg.status} />
          <Button asChild size="sm">
            <Link href={`/approvals?package=${encodeURIComponent(data.pkg.id)}`}>
              {t.pkg.goToApproval}
            </Link>
          </Button>
        </div>
      </div>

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
                    <div className="space-y-2 rounded-[8px] border border-[var(--border)] bg-[var(--canvas)] p-4">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-[var(--text-2)]">
                          {t.pkg.englishCol}
                        </span>
                        {enVar ? (
                          <span
                            className={cn(
                              "font-mono text-[11px] tabular-nums",
                              enVar.body.length <= limit
                                ? "text-[var(--text-3)]"
                                : "text-[var(--danger)]"
                            )}
                          >
                            {enVar.body.length}/{limit} {t.pkg.chars}
                          </span>
                        ) : null}
                      </div>
                      <p dir="ltr" className="text-[13px] leading-relaxed text-[var(--text)]">
                        {enVar?.body ?? t.common.empty}
                      </p>
                    </div>

                    <div className="space-y-2 rounded-[8px] border border-[var(--border)] bg-[var(--canvas)] p-4">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="font-medium text-[var(--text-2)]">
                          {t.pkg.arabicCol}
                        </span>
                        {arVar ? (
                          <span
                            className={cn(
                              "font-mono text-[11px] tabular-nums",
                              arVar.body.length <= limit
                                ? "text-[var(--text-3)]"
                                : "text-[var(--danger)]"
                            )}
                          >
                            {arVar.body.length}/{limit} {t.pkg.chars}
                          </span>
                        ) : null}
                      </div>
                      <p
                        dir="rtl"
                        className="text-right font-[var(--font-arabic)] text-[13px] leading-relaxed text-[var(--text)]"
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{t.pkg.complianceTitle}</CardTitle>
            <Badge
              variant={data.compliance?.passed ? "success" : "warning"}
              dotColor={data.compliance?.passed ? "success" : "warning"}
            >
              {data.compliance?.passed ? t.pkg.passed : t.pkg.flagged}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3 text-[13px]">
            {data.compliance ? (
              <>
                <div className="flex justify-between">
                  <span className="text-[var(--text-2)]">{t.pkg.toneScore}</span>
                  <span className="font-mono tabular-nums text-[var(--text)]">
                    {Math.round(Number(data.compliance.tone_score) * 100)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-2)]">{t.pkg.bannedFound}</span>
                  <span>
                    {data.compliance.banned_found.length === 0
                      ? t.pkg.none
                      : data.compliance.banned_found.join(", ")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-2)]">
                    {t.pkg.missingDisclaimers}
                  </span>
                  <span>
                    {data.compliance.missing_disclaimers.length === 0
                      ? t.pkg.none
                      : data.compliance.missing_disclaimers.join(", ")}
                  </span>
                </div>
                <p className="rounded-[8px] border border-[var(--border)] bg-[var(--canvas)] p-3 text-[12px] text-[var(--text-2)]">
                  {data.compliance.notes}
                </p>
              </>
            ) : (
              <p className="text-[var(--text-3)]">{t.common.empty}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.pkg.briefTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.briefs.length === 0 ? (
              <p className="text-[13px] text-[var(--text-3)]">{t.common.empty}</p>
            ) : (
              data.briefs.map((brief) => (
                <div
                  key={brief.id}
                  className="space-y-2 rounded-[8px] border border-[var(--border)] bg-[var(--canvas)] p-3.5 text-[13px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className="font-mono uppercase">
                      {brief.platform} · {brief.width}×{brief.height}
                    </Badge>
                    <Badge
                      variant={brief.ai_assisted ? "warning" : "success"}
                      dotColor={brief.ai_assisted ? "warning" : "success"}
                    >
                      {brief.ai_assisted ? t.pkg.yesLabeled : t.pkg.noManual}
                    </Badge>
                  </div>
                  <div className="text-[12px] text-[var(--text-2)]">
                    {t.pkg.assetLicense}: {brief.asset_license}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>{t.pkg.groundingTitle}</CardTitle>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t.pkg.claim}</TableHead>
              <TableHead>{t.pkg.sourcePath}</TableHead>
              <TableHead className="text-end">{t.pkg.verification}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.claims.map((claim) => (
              <TableRow key={claim.id}>
                <TableCell>{claim.claim}</TableCell>
                <TableCell className="font-mono text-[12px] text-[var(--text-2)]">
                  {claim.source_path}
                </TableCell>
                <TableCell className="text-end">
                  <Badge
                    variant={claim.verified ? "success" : "danger"}
                    dotColor={claim.verified ? "success" : "danger"}
                  >
                    {claim.verified ? t.pkg.verified : t.pkg.unsupported}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
