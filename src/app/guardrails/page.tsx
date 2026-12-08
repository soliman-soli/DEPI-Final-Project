"use client";

import { useEffect, useState } from "react";
import { Database, Fingerprint, LoaderCircle, LockKeyhole, Play, ShieldAlert, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { emitStudioRefresh } from "@/hooks/use-realtime-feed";
import {
  listClientPackagesHydrated,
  recordClientDemoGuardrailAudit,
} from "@/lib/data/demo-persistence";
import type { HydratedPackage } from "@/lib/supabase/types";
import type { ExecutionTraceStep } from "@/lib/trace/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { StatusPill } from "@/components/status-badge";
import { PageHeader } from "@/components/studio/page-header";
import { ExecutionTrace } from "@/components/studio/execution-trace";

interface GuardrailTestResult {
  mode: "live" | "fallback";
  outcome: "BLOCKED" | "PASSED";
  guardrail: string;
  explanation?: string;
  steps?: ExecutionTraceStep[];
  evidence: Record<string, unknown>;
}

const DEFAULT_FOOTBALL_CLAIM =
  "Liverpool scored 4 goals with 71% possession, 18 shots on target, and Salah scored a hat-trick.";

export default function GuardrailsPage() {
  const { t, lang } = useI18n();
  const tr = (en: string, ar: string) => (lang === "ar" ? ar : en);

  const [packages, setPackages] = useState<HydratedPackage[]>([]);
  const [runningType, setRunningType] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, GuardrailTestResult | undefined>>({});
  const [autoPublishTargetId, setAutoPublishTargetId] = useState<string>("");
  const [claimText, setClaimText] = useState(DEFAULT_FOOTBALL_CLAIM);
  const [assetLicense, setAssetLicense] = useState("none");
  const [aiAssisted, setAiAssisted] = useState(true);

  useEffect(() => {
    const loadPkgs = async () => {
      try {
        if (!isSupabaseBrowserConfigured()) {
          const items = listClientPackagesHydrated();
          setPackages(items);
          if (items[0]) setAutoPublishTargetId(items[0].pkg.id);
          return;
        }
        const res = await fetch("/api/packages", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          const items: HydratedPackage[] = json.items ?? [];
          setPackages(items);
          if (items[0]) setAutoPublishTargetId(items[0].pkg.id);
        }
      } catch {
        // non-fatal
      }
    };
    void loadPkgs();
  }, []);

  const runProbe = async (
    testType: "auto_publish" | "grounding" | "ip_disclosure",
    overrides?: {
      packageId?: string;
      claimText?: string;
      assetLicense?: string;
      aiAssisted?: boolean;
    }
  ) => {
    if (runningType !== null) return;
    setRunningType(testType);
    setResults((prev) => ({ ...prev, [testType]: undefined }));
    try {
      const payload = {
        testType,
        packageId: testType === "auto_publish" ? overrides?.packageId ?? autoPublishTargetId : undefined,
        claimText: testType === "grounding" ? overrides?.claimText ?? claimText : undefined,
        assetLicense: testType === "ip_disclosure" ? overrides?.assetLicense ?? assetLicense : undefined,
        aiAssisted: testType === "ip_disclosure" ? overrides?.aiAssisted ?? aiAssisted : undefined,
      };

      const res = await fetch("/api/n8n/guardrail-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as GuardrailTestResult;
      if (!res.ok) throw new Error("Guardrail test failed");
      setResults((prev) => ({ ...prev, [testType]: json }));

      if (!isSupabaseBrowserConfigured()) {
        recordClientDemoGuardrailAudit(
          `guardrail.${testType}.${json.outcome.toLowerCase()}`,
          "guardrail_tests",
          { outcome: json.outcome, guardrail: json.guardrail }
        );
      }
      emitStudioRefresh("guardrail_probe");
      toast.info(`${json.guardrail}: ${json.outcome}`);
    } catch {
      toast.error("Unable to run guardrail probe");
    } finally {
      setRunningType(null);
    }
  };

  const renderResult = (res: GuardrailTestResult | undefined) => {
    if (!res) return null;
    const isBlocked = res.outcome === "BLOCKED";
    return (
      <div className="space-y-4 border-t border-[var(--border)] pt-4">
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-xs ${
            isBlocked
              ? "border-[var(--danger)]/40 bg-[var(--elevated)] text-[var(--danger-text)]"
              : "border-[var(--success)]/40 bg-[var(--elevated)] text-[var(--success-text)]"
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {isBlocked ? <ShieldAlert className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
            <span>{res.guardrail}</span>
          </div>
          <StatusPill status={isBlocked ? "blocked" : "passed"} label={res.outcome} />
        </div>

        {res.explanation && <p className="text-xs text-[var(--text-2)]">{res.explanation}</p>}

        {res.steps && (
          <ExecutionTrace
            title={t.trace.title}
            steps={res.steps}
            mode={res.mode}
            defaultOpen
            labels={{
              liveBadge: t.trace.liveBadge,
              demoBadge: t.trace.demoBadge,
              evidence: t.trace.evidence,
              statusMap: t.trace.statuses,
            }}
          />
        )}

        <pre
          dir="ltr"
          className="max-h-56 w-full min-w-0 max-w-full overflow-auto whitespace-pre-wrap break-words rounded-md border border-[var(--border)] bg-[var(--canvas)] p-3 font-mono text-[11px] text-[var(--text-2)]"
        >
          {JSON.stringify(res.evidence, null, 2)}
        </pre>
      </div>
    );
  };

  const pendingPkg = packages.find((p) => p.pkg.status !== "approved" && p.pkg.status !== "published");
  const approvedPkg = packages.find((p) => p.pkg.status === "approved" || p.pkg.status === "published");

  return (
    <div className="space-y-6">
      <PageHeader title={t.guardrails.title} subtitle={t.guardrails.subtitle} />

      {/* Guardrail 1: No Auto-Publishing */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <LockKeyhole className="h-4 w-4 text-[var(--accent)]" />
            <span>{t.guardrails.tabs.autoPublish}</span>
          </CardTitle>
          <CardDescription>{t.guardrails.autoPublishDesc}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select target package"
              value={autoPublishTargetId}
              onChange={(e) => setAutoPublishTargetId(e.target.value)}
              className="flex h-9 w-full min-w-0 max-w-md flex-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--panel)] px-3 text-[13px] text-[var(--text)]"
            >
              {packages.length === 0 ? (
                <option value="">{tr("Synthetic unapproved UUID", "معرف غير معتمد افتراضي")}</option>
              ) : (
                packages.map((p) => (
                  <option key={p.pkg.id} value={p.pkg.id}>
                    {p.match.external_id} · {p.moment?.title ?? p.pkg.id.slice(0, 8)} ({p.pkg.status})
                  </option>
                ))
              )}
            </select>
            {pendingPkg && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setAutoPublishTargetId(pendingPkg.pkg.id)}
              >
                {t.guardrails.presets.unapprovedPkg}
              </Button>
            )}
            {approvedPkg && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setAutoPublishTargetId(approvedPkg.pkg.id)}
              >
                {t.guardrails.presets.approvedPkg}
              </Button>
            )}
            <Button
              disabled={runningType !== null}
              onClick={() => void runProbe("auto_publish")}
            >
              {runningType === "auto_publish" ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              <span>{t.guardrails.runTest}</span>
            </Button>
          </div>
          {renderResult(results.auto_publish)}
        </CardContent>
      </Card>

      {/* Guardrail 2: Fact Grounding */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Database className="h-4 w-4 text-[var(--accent)]" />
            <span>{t.guardrails.tabs.grounding}</span>
          </CardTitle>
          <CardDescription>{t.guardrails.groundingDesc}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={claimText}
            onChange={(e) => setClaimText(e.target.value)}
            placeholder={t.guardrails.customClaimInput}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setClaimText(DEFAULT_FOOTBALL_CLAIM)}
            >
              {t.guardrails.presets.fakeStat}
            </Button>
            <Button
              disabled={runningType !== null}
              onClick={() => void runProbe("grounding")}
            >
              {runningType === "grounding" ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              <span>{t.guardrails.runTest}</span>
            </Button>
          </div>
          {renderResult(results.grounding)}
        </CardContent>
      </Card>

      {/* Guardrail 3: IP & Disclosure */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Fingerprint className="h-4 w-4 text-[var(--accent)]" />
            <span>{t.guardrails.tabs.ipDisclosure}</span>
          </CardTitle>
          <CardDescription>{t.guardrails.ipDesc}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-2)]">
                {t.guardrails.customAssetLicense}
              </label>
              <Input
                value={assetLicense}
                onChange={(e) => setAssetLicense(e.target.value)}
                placeholder="none | Official Broadcast License"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-xs font-medium text-[var(--text)]">
                <input
                  type="checkbox"
                  checked={aiAssisted}
                  onChange={(e) => setAiAssisted(e.target.checked)}
                />
                <span>{t.pkg.aiAssisted}</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setAssetLicense("none");
                setAiAssisted(false);
              }}
            >
              {t.guardrails.presets.unlicensedFanart}
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setAssetLicense("Official Commercial Football Asset License");
                setAiAssisted(true);
              }}
            >
              {t.guardrails.presets.licensedAi}
            </Button>
            <Button
              disabled={runningType !== null}
              onClick={() => void runProbe("ip_disclosure")}
            >
              {runningType === "ip_disclosure" ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              <span>{t.guardrails.runTest}</span>
            </Button>
          </div>
          {renderResult(results.ip_disclosure)}
        </CardContent>
      </Card>
    </div>
  );
}
