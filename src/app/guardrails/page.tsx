"use client";

import React, { useState } from "react";
import { Play } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { emitStudioRefresh } from "@/hooks/use-realtime-feed";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface GuardrailTestResult {
  mode: string;
  outcome: "BLOCKED" | "PASSED";
  guardrail: string;
  evidence: Record<string, unknown>;
}

export default function GuardrailsPage() {
  const { t } = useI18n();
  const [runningType, setRunningType] = useState<string | null>(null);
  const [results, setResults] = useState<
    Record<string, GuardrailTestResult | undefined>
  >({});
  const [claimText, setClaimText] = useState(
    "Faker secured 99% winrate with 24/0/18 KDA and 8 Barons in Game 3."
  );
  const [assetLicense, setAssetLicense] = useState("none");
  const [aiAssisted, setAiAssisted] = useState(true);

  const runProbe = async (
    testType: "auto_publish" | "grounding" | "ip_disclosure"
  ) => {
    setRunningType(testType);
    try {
      const res = await fetch("/api/n8n/guardrail-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testType,
          claimText: testType === "grounding" ? claimText : undefined,
          assetLicense: testType === "ip_disclosure" ? assetLicense : undefined,
          aiAssisted: testType === "ip_disclosure" ? aiAssisted : undefined,
        }),
      });
      const json = (await res.json()) as GuardrailTestResult;
      if (!res.ok) throw new Error("Guardrail test failed");
      setResults((prev) => ({ ...prev, [testType]: json }));
      emitStudioRefresh("guardrail_probe");
      toast.info(`${json.guardrail}: ${json.outcome}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Test failed");
    } finally {
      setRunningType(null);
    }
  };

  const renderEvidence = (res?: GuardrailTestResult) => {
    if (!res) return null;
    const isBlocked = res.outcome === "BLOCKED";
    return (
      <div className="mt-4 space-y-2 rounded-[8px] border border-[var(--border)] bg-[var(--canvas)] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <Badge
            variant={isBlocked ? "danger" : "success"}
            dotColor={isBlocked ? "danger" : "primary"}
          >
            {res.outcome}
          </Badge>
          <span className="font-mono text-[11px] text-[var(--text-3)]">
            {t.guardrails.evidenceTitle} · {res.mode}
          </span>
        </div>
        <pre className="overflow-auto font-mono text-[12px] leading-relaxed text-[var(--text-2)]">
          {JSON.stringify(res.evidence, null, 2)}
        </pre>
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
        {/* Section 1: Zero Auto-Publishing */}
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <CardTitle>{t.guardrails.tabs.autoPublish}</CardTitle>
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
          {results.auto_publish ? (
            <CardContent>{renderEvidence(results.auto_publish)}</CardContent>
          ) : null}
        </Card>

        {/* Section 2: Fact and Stat Grounding */}
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <CardTitle>{t.guardrails.tabs.grounding}</CardTitle>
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
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-2)]">
                {t.guardrails.customClaimInput}
              </label>
              <Textarea
                value={claimText}
                onChange={(e) => setClaimText(e.target.value)}
              />
            </div>
            {renderEvidence(results.grounding)}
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
                <label className="flex items-center gap-2 text-[13px] text-[var(--text-2)] cursor-pointer">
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
            {renderEvidence(results.ip_disclosure)}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
