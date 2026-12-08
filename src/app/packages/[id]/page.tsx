"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarClock, ImageIcon, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { isAllowedImageUrl } from "@/lib/outbox/validation";
import { getMatchScore, getMatchTeams } from "@/lib/football/dossier";
import { listClientPackagesHydrated } from "@/lib/data/demo-persistence";
import type { HydratedPackage } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/studio/error-state";
import { PageHeader } from "@/components/studio/page-header";
import { StatusBadge } from "@/components/status-badge";

export default function PackageDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { t } = useI18n();

  const [item, setItem] = useState<HydratedPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadPkg = useCallback(async () => {
    setErrorMsg(null);
    try {
      if (!isSupabaseBrowserConfigured()) {
        const found = listClientPackagesHydrated().find((p) => p.pkg.id === id) ?? null;
        if (!found) throw new Error("Package not found");
        setItem(found);
        setLoading(false);
        return;
      }

      const res = await fetch(`/api/packages/${id}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Package not found");
      const json = await res.json();
      setItem(json.data ?? null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load package";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadPkg();
  }, [loadPkg]);

  if (loading) return <Skeleton className="h-96 w-full" />;
  if (errorMsg || !item) {
    return (
      <div className="space-y-4">
        <Link href="/approvals">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
            <span>{t.common.back}</span>
          </Button>
        </Link>
        <ErrorState message={errorMsg ?? "Package not found"} onRetry={loadPkg} />
      </div>
    );
  }

  const { home, away } = getMatchTeams(item.match.payload);
  const score = getMatchScore(item.match.payload);

  return (
    <div className="space-y-6">
      <PageHeader
        title={item.moment?.title ?? item.match.external_id}
        subtitle={`${home.name} ${score.home} - ${score.away} ${away.name} · ${item.match.external_id} · ${item.match.payload.sponsor}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={item.pkg.status} />
            <Link href="/approvals">
              <Button size="sm">{t.pkg.goToApproval}</Button>
            </Link>
          </div>
        }
      />

      {item.moment && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent)]" />
              <CardTitle className="text-sm">{t.approvals.aiLabel}</CardTitle>
              <Badge variant="outline">{item.moment.kind}</Badge>
              {typeof item.moment.minute === "number" && (
                <Badge variant="accent">{item.moment.minute}&apos;</Badge>
              )}
            </div>
            {item.moment.scheduled_for && (
              <div className="flex items-center gap-1.5 font-mono text-xs text-[var(--text-3)]">
                <CalendarClock className="h-3.5 w-3.5" />
                <span>{new Date(item.moment.scheduled_for).toLocaleString()}</span>
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            {isAllowedImageUrl(item.moment.image_url) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={item.moment.image_url!}
                alt={item.moment.title ?? "Moment illustration"}
                className="aspect-video w-full max-w-2xl rounded-md border border-[var(--border)] object-cover"
              />
            ) : (
              <div className="flex h-36 max-w-2xl items-center justify-center gap-2 rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--elevated)] text-xs text-[var(--text-3)]">
                <ImageIcon className="h-4 w-4" />
                <span>{t.approvals.generatingImage}</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t.pkg.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="x">
            <TabsList>
              <TabsTrigger value="x">{t.pkg.platforms.x}</TabsTrigger>
              <TabsTrigger value="instagram">{t.pkg.platforms.instagram}</TabsTrigger>
              <TabsTrigger value="linkedin">{t.pkg.platforms.linkedin}</TabsTrigger>
            </TabsList>
            {(["x", "instagram", "linkedin"] as const).map((pf) => {
              const en = item.variants.find((v) => v.platform === pf && v.language === "en");
              const ar = item.variants.find((v) => v.platform === pf && v.language === "ar-eg");
              return (
                <TabsContent key={pf} value={pf}>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] p-4">
                      <div className="mb-2 text-xs font-semibold text-[var(--text-2)]">
                        {t.pkg.englishCol}
                      </div>
                      <p className="whitespace-pre-wrap text-[13px] text-[var(--text)]">
                        {en?.body ?? "—"}
                      </p>
                    </div>
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] p-4">
                      <div className="mb-2 text-xs font-semibold text-[var(--text-2)]">
                        {t.pkg.arabicCol}
                      </div>
                      <p dir="rtl" className="whitespace-pre-wrap text-[13px] text-[var(--text)]">
                        {ar?.body ?? "—"}
                      </p>
                    </div>
                  </div>
                </TabsContent>
              );
            })}
          </Tabs>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
              <span>{t.pkg.complianceTitle}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--text-2)]">{t.common.status}</span>
              <Badge variant={item.compliance?.passed ? "success" : "warning"}>
                {item.compliance ? (item.compliance.passed ? t.pkg.passed : t.pkg.flagged) : "—"}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-2)]">{t.pkg.toneScore}</span>
              <span className="font-mono">
                {item.compliance ? `${Math.round(Number(item.compliance.tone_score) * 100)}%` : "—"}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">{t.pkg.briefTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[var(--text-2)]">{t.pkg.dimensions}</span>
              <span className="font-mono">
                {item.briefs[0] ? `${item.briefs[0].width}×${item.briefs[0].height}` : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-2)]">{t.pkg.aiAssisted}</span>
              <span>{item.briefs[0]?.ai_assisted ? t.pkg.yesLabeled : t.pkg.noManual}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-2)]">{t.pkg.assetLicense}</span>
              <span>{item.briefs[0]?.asset_license ?? "—"}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {item.claims.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">{t.pkg.groundingTitle}</CardTitle>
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
                {item.claims.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>{c.claim}</TableCell>
                    <TableCell className="font-mono text-xs">{c.source_path}</TableCell>
                    <TableCell>
                      <Badge variant={c.verified ? "success" : "danger"}>
                        {c.verified ? t.pkg.verified : t.pkg.unsupported}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
