"use client";

import { useState } from "react";
import { Play, ShieldCheck, ShieldAlert, LockKeyhole, Fingerprint, Database, LoaderCircle } from "lucide-react";
import "../nexus-compliance.css";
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
import { StatusPill } from "@/components/status-badge";
import { PageHeader } from "@/components/studio/page-header";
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
  const { t, lang } = useI18n();
  const [runningType, setRunningType] = useState<string | null>(null);
  const [results, setResults] = useState<
    Record<string, GuardrailTestResult | undefined>
  >({});
  const [autoPublishTargetId, setAutoPublishTargetId] = useState(UNAPPROVED_PKG_ID);
  const [publishPreset, setPublishPreset] = useState("unapproved");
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
    if (runningType !== null) return;
    setRunningType(testType);
    setResults((prev) => ({ ...prev, [testType]: undefined }));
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
      <div className={`nexus-probe-result ${isBlocked ? "is-blocked" : "is-passed"} mt-4 space-y-3 pt-3.5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusPill
              status={isBlocked ? "blocked" : "passed"}
              label={res.outcome}
            />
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

  const completed = Object.values(results).filter(Boolean);
  const blocked = completed.filter((r) => r?.outcome === "BLOCKED").length;
  const tr = (en: string, ar: string) => lang === "ar" ? ar : en;

  return (
    <div className="nexus-compliance nexus-guardrails space-y-6">
      <div className="nexus-compliance-hero">
        <div className="nexus-compliance-kicker"><ShieldCheck size={15} /> NEXUS / TRUST & SAFETY</div>
      <PageHeader
        title={t.guardrails.title}
        subtitle={t.guardrails.subtitle}
      />
      </div>
      <div className="nexus-compliance-metrics">
        {[
          { icon: Database, label: tr("Latest probe results", "نتائج الاختبارات الأخيرة"), value: completed.length, color: "#38D9F5" },
          { icon: ShieldAlert, label: tr("Blocked outcomes", "نتائج المنع"), value: blocked, color: "#EAC574" },
          { icon: ShieldCheck, label: tr("Passed outcomes", "نتائج السماح"), value: completed.length - blocked, color: "#37E6B0" },
        ].map(({ icon: Icon, label, value, color }) => (
          <div className="nexus-compliance-metric" key={label}>
            <div className="nexus-compliance-icon" style={{color}}><Icon size={22} /></div>
            <div><strong>{value}</strong><span>{label}</span></div>
          </div>
        ))}
      </div>
      <p className="nexus-compliance-note">{tr("Session results only. A blocked unsafe probe is an expected protection outcome, not a system failure.", "النتائج تخص الجلسة الحالية فقط. منع اختبار غير آمن نتيجة حماية متوقعة وليس فشلاً للنظام.")}</p>

      <div className="space-y-4">
        {/* Section 1: No Auto-Publishing */}
        <Card className="nexus-compliance-card nexus-probe-card">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="nexus-probe-label"><LockKeyhole size={19} /> 01 / GUARDRAIL</div>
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
              {runningType ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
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
                disabled={runningType !== null}
                variant={publishPreset === "unapproved" ? "secondary" : "outline"}
                size="sm"
                onClick={() => {
                  const target =
                    listClientPackagesHydrated().find(
                      (p) =>
                        p.pkg.status !== "approved" && p.pkg.status !== "published",
                    )?.pkg.id ?? "unapproved-probe-pkg";
                  setPublishPreset("unapproved");
                  setAutoPublishTargetId(target);
                  void runProbe("auto_publish", { packageId: target });
                }}
              >
                {t.guardrails.presets.unapprovedPkg}
              </Button>
              <Button
                type="button"
                disabled={runningType !== null}
                variant={publishPreset === "approved" ? "secondary" : "outline"}
                size="sm"
                onClick={() => {
                  const target =
                    listClientPackagesHydrated().find(
                      (p) =>
                        p.pkg.status === "approved" || p.pkg.status === "published",
                    )?.pkg.id ?? APPROVED_PKG_ID;
                  setPublishPreset("approved");
                  setAutoPublishTargetId(target);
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
        <Card className="nexus-compliance-card nexus-probe-card">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="nexus-probe-label"><Database size={19} /> 02 / GUARDRAIL</div>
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
              {runningType ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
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
                disabled={runningType !== null}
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
                disabled={runningType !== null}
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
        <Card className="nexus-compliance-card nexus-probe-card">
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="nexus-probe-label"><Fingerprint size={19} /> 03 / GUARDRAIL</div>
              <CardTitle>{t.guardrails.tabs.ipDisclosure}</CardTitle>
              <CardDescription>{t.guardrails.ipDesc}</CardDescription>
            </div>
            <Button
              size="sm"
              onClick={() => void runProbe("ip_disclosure")}
              disabled={runningType !== null}
            >
              {runningType ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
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
                disabled={runningType !== null}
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
                disabled={runningType !== null}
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
