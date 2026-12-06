"use client";

import React, { useState } from "react";
import { Play } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { emitStudioRefresh } from "@/hooks/use-realtime-feed";
import {
  listClientPackagesHydrated,
  recordClientDemoGuardrailAudit,
} from "@/lib/data/demo-persistence";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ExecutionTrace } from "@/components/studio/execution-trace";
import { WarmTooltip } from "@/components/react-bits/warm-tooltip";
import type { ExecutionTraceStep } from "@/lib/trace/types";

interface GuardrailTestResult {
  mode: "live" | "fallback";
  outcome: "BLOCKED" | "PASSED";
  guardrail: string;
  explanation?: string;
  steps?: ExecutionTraceStep[];
  evidence: Record<string, unknown>;
}

const UNAPPROVED_PKG_ID = "44444444-4444-4444-8444-444444444402";
const APPROVED_PKG_ID = "44444444-4444-4444-8444-444444444401";

export default function GuardrailsPage() {
  const { t } = useI18n();
  const [runningType, setRunningType] = useState<string | null>(null);
  const [results, setResults] = useState<
    Record<string, GuardrailTestResult | undefined>
  >({});
  const [autoPublishTargetId, setAutoPublishTargetId] = useState(UNAPPROVED_PKG_ID);
  const [claimText, setClaimText] = useState(
    "Faker secured 99% winrate with 24/0/18 KDA and 8 Barons in Game 3.",
  );
  const [assetLicense, setAssetLicense] = useState("none");
  const [aiAssisted, setAiAssisted] = useState(true);

  const runProbe = async (
    testType: "auto_publish" | "grounding" | "ip_disclosure",
    overrides?: {
      packageId?: string;
      claimText?: string;
      assetLicense?: string;
      aiAssisted?: boolean;
    },
  ) => {
    setRunningType(testType);
    try {
      const payload = {
        testType,
        packageId:
          testType === "auto_publish"
            ? overrides?.packageId ?? autoPublishTargetId
            : undefined,
        claimText:
          testType === "grounding"
            ? overrides?.claimText ?? claimText
            : undefined,
        assetLicense:
          testType === "ip_disclosure"
            ? overrides?.assetLicense ?? assetLicense
            : undefined,
        aiAssisted:
          testType === "ip_disclosure"
            ? overrides?.aiAssisted ?? aiAssisted
            : undefined,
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
          { outcome: json.outcome, guardrail: json.guardrail },
        );
      }

      emitStudioRefresh("guardrail_probe");
      toast.info(`${json.guardrail}: ${json.outcome}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Test failed");
    } finally {
      setRunningType(null);
    }
  };

  const renderResult = (res?: GuardrailTestResult) => {
    if (!res) return null;
    const isBlocked = res.outcome === "BLOCKED";
    return (
      <div className="mt-4 space-y-3 border-t border-[var(--border)] pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge
              variant={isBlocked ? "danger" : "success"}
              dotColor={isBlocked ? "danger" : "success"}
            >
              {res.outcome}
            </Badge>
            {res.explanation ? (
              <span className="text-[13px] text-[var(--text)]">
                {res.explanation}
              </span>
            ) : null}
          </div>
          <span className="font-mono text-[11px] text-[var(--text-3)]">
            {res.mode === "live" ? t.trace.liveBadge : t.trace.demoBadge}
          </span>
        </div>

        {Array.isArray(res.steps) && res.steps.length > 0 ? (
          <ExecutionTrace
            title={t.trace.title}
            steps={res.steps}
            mode={res.mode === "live" ? "live" : "fallback"}
            labels={{
              liveBadge: t.trace.liveBadge,
              demoBadge: t.trace.demoBadge,
              evidence: t.trace.evidence,
              statusMap: t.trace.statuses,
            }}
          />
        ) : null}

        <details className="border-t border-[var(--border)] pt-2">
          <summary className="cursor-pointer py-1 text-xs font-medium text-[var(--text-2)] hover:text-[var(--text)]">
            {t.guardrails.evidenceTitle}
          </summary>
          <pre
            dir="ltr"
            className="mt-1.5 max-h-64 overflow-auto rounded-[6px] border border-[var(--border)] bg-[var(--canvas)] p-3.5 text-left font-mono text-[12px] leading-relaxed text-[var(--text-2)]"
          >
            {JSON.stringify(res.evidence, null, 2)}
          </pre>
        </details>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
          {t.guardrails.title}
        </h1>
        <p className="mt-1 text-[13px] text-[var(--text-2)]">
          {t.guardrails.subtitle}
        </p>
      </div>

      <div className="space-y-4">
        {/* Section 1: No Auto-Publishing */}
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <WarmTooltip content="Enforced by PostgreSQL trigger trg_guardrail1_publish_log before any row enters publish_log.">
                <CardTitle className="inline-block cursor-help border-b border-dotted border-[var(--border-strong)]">
                  {t.guardrails.tabs.autoPublish}
                </CardTitle>
              </WarmTooltip>
              <CardDescription>{t.guardrails.autoPublishDesc}</CardDescription>
            </div>
            <Button
              size="sm"
              onClick={() => void runProbe("auto_publish")}
              disabled={runningType !== null}
            >
              <Play className="h-3.5 w-3.5" />
              <span>
                {runningType === "auto_publish"
                  ? t.guardrails.running
                  : t.guardrails.runTest}
              </span>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-medium text-[var(--text-3)]">
                {t.guardrails.presets.label}:
              </span>
              <Button
                type="button"
                variant={autoPublishTargetId === UNAPPROVED_PKG_ID ? "secondary" : "outline"}
                size="sm"
                onClick={() => {
                  const target =
                    listClientPackagesHydrated().find(
                      (p) =>
                        p.pkg.status !== "approved" && p.pkg.status !== "published",
                    )?.pkg.id ?? "unapproved-probe-pkg";
                  setAutoPublishTargetId(UNAPPROVED_PKG_ID);
                  void runProbe("auto_publish", { packageId: target });
                }}
              >
                {t.guardrails.presets.unapprovedPkg}
              </Button>
              <Button
                type="button"
                variant={autoPublishTargetId === APPROVED_PKG_ID ? "secondary" : "outline"}
                size="sm"
                onClick={() => {
                  const target =
                    listClientPackagesHydrated().find(
                      (p) =>
                        p.pkg.status === "approved" || p.pkg.status === "published",
                    )?.pkg.id ?? APPROVED_PKG_ID;
                  setAutoPublishTargetId(APPROVED_PKG_ID);
                  void runProbe("auto_publish", { packageId: target });
                }}
              >
                {t.guardrails.presets.approvedPkg}
              </Button>
            </div>
            {renderResult(results.auto_publish)}
          </CardContent>
        </Card>

        {/* Section 2: Fact Grounding */}
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <WarmTooltip content="Every numeric claim in a social draft must map to a field path inside matches.payload JSON.">
                <CardTitle className="inline-block cursor-help border-b border-dotted border-[var(--border-strong)]">
                  {t.guardrails.tabs.grounding}
                </CardTitle>
              </WarmTooltip>
              <CardDescription>{t.guardrails.groundingDesc}</CardDescription>
            </div>
            <Button
              size="sm"
              onClick={() => void runProbe("grounding")}
              disabled={runningType !== null}
            >
              <Play className="h-3.5 w-3.5" />
              <span>
                {runningType === "grounding"
                  ? t.guardrails.running
                  : t.guardrails.runTest}
              </span>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-medium text-[var(--text-3)]">
                {t.guardrails.presets.label}:
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const val =
                    "Faker secured 99% winrate with 24/0/18 KDA and 8 Barons in Game 3.";
                  setClaimText(val);
                  void runProbe("grounding", { claimText: val });
                }}
              >
                {t.guardrails.presets.fakeStat}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const val =
                    "Faker earned MVP with 11/2/19 KDA and 32.4% damage share (+5.4k gold at 25m).";
                  setClaimText(val);
                  void runProbe("grounding", { claimText: val });
                }}
              >
                {t.guardrails.presets.realStat}
              </Button>
            </div>
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-2)]">
                {t.guardrails.customClaimInput}
              </label>
              <Textarea
                value={claimText}
                onChange={(e) => setClaimText(e.target.value)}
              />
            </div>
            {renderResult(results.grounding)}
          </CardContent>
        </Card>

        {/* Section 3: IP and Disclosure */}
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <CardTitle>{t.guardrails.tabs.ipDisclosure}</CardTitle>
              <CardDescription>{t.guardrails.ipDesc}</CardDescription>
            </div>
            <Button
              size="sm"
              onClick={() => void runProbe("ip_disclosure")}
              disabled={runningType !== null}
            >
              <Play className="h-3.5 w-3.5" />
              <span>
                {runningType === "ip_disclosure"
                  ? t.guardrails.running
                  : t.guardrails.runTest}
              </span>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] font-medium text-[var(--text-3)]">
                {t.guardrails.presets.label}:
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAssetLicense("none");
                  setAiAssisted(true);
                  void runProbe("ip_disclosure", {
                    assetLicense: "none",
                    aiAssisted: true,
                  });
                }}
              >
                {t.guardrails.presets.unlicensedFanart}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const lic = "Official League Broadcast License #LCK-2026-088";
                  setAssetLicense(lic);
                  setAiAssisted(true);
                  void runProbe("ip_disclosure", {
                    assetLicense: lic,
                    aiAssisted: true,
                  });
                }}
              >
                {t.guardrails.presets.licensedAi}
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-2)]">
                  {t.guardrails.customAssetLicense}
                </label>
                <Input
                  value={assetLicense}
                  onChange={(e) => setAssetLicense(e.target.value)}
                  placeholder="none | Official Broadcast License #123"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[var(--text-2)]">
                  <input
                    type="checkbox"
                    checked={aiAssisted}
                    onChange={(e) => setAiAssisted(e.target.checked)}
                    className="h-4 w-4 accent-[var(--primary)]"
                  />
                  <span>{t.pkg.aiAssisted}</span>
                </label>
              </div>
            </div>
            {renderResult(results.ip_disclosure)}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
