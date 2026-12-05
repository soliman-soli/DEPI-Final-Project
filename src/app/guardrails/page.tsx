"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Check, Megaphone, Play, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { emitStudioRefresh } from "@/hooks/use-realtime-feed";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DecryptedText } from "@/components/react-bits/decrypted-text";

interface GuardrailTestResult {
  mode: string;
  outcome: "BLOCKED" | "PASSED";
  guardrail: string;
  evidence: Record<string, unknown>;
}

export default function GuardrailsPage() {
  const { t } = useI18n();
  const prefersReduced = useReducedMotion();
  const [running, setRunning] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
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
    setRunning(true);
    setRippleKey((k) => k + 1);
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
      setRunning(false);
    }
  };

  const renderResult = (res?: GuardrailTestResult) => {
    if (!res) return null;
    const isBlocked = res.outcome === "BLOCKED";
    const keyStr = `${res.guardrail}-${JSON.stringify(res.evidence)}`;

    return (
      <motion.div
        key={keyStr}
        initial={
          prefersReduced
            ? { opacity: 0 }
            : isBlocked
              ? { opacity: 0, rotateY: 80, scale: 0.94 }
              : { opacity: 0, y: 10, scale: 0.97 }
        }
        animate={
          prefersReduced
            ? { opacity: 1 }
            : { opacity: 1, rotateY: 0, y: 0, scale: 1 }
        }
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className={`mt-5 rounded-[16px] border p-5 space-y-4 ${
          isBlocked
            ? "border-[var(--danger)]/60 bg-[color-mix(in_srgb,var(--danger)_10%,var(--bg))]"
            : "border-[var(--primary)]/50 bg-[color-mix(in_srgb,var(--primary)_10%,var(--bg))]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {isBlocked ? (
              <div className="flex h-11 w-8 items-center justify-center rounded-[6px] bg-[var(--danger)] text-white shadow-md">
                <ShieldAlert className="h-5 w-5" />
              </div>
            ) : (
              <motion.div
                initial={prefersReduced ? false : { scale: 0.4 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 18 }}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--primary)] text-white shadow-md"
              >
                <Check className="h-5 w-5" />
              </motion.div>
            )}

            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)]">
                {isBlocked ? "RED CARD ISSUED" : "REFEREE CLEARED"}
              </div>
              <DecryptedText
                text={res.outcome}
                triggerKey={keyStr}
                className={`font-display text-2xl font-extrabold ${
                  isBlocked ? "text-[var(--danger)]" : "text-[var(--primary)]"
                }`}
              />
            </div>
          </div>

          <Badge variant="outline" className="font-mono">
            mode: {res.mode}
          </Badge>
        </div>

        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          {t.guardrails.evidenceTitle}
        </div>
        <pre className="overflow-auto rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 font-mono text-xs leading-relaxed">
          {JSON.stringify(res.evidence, null, 2)}
        </pre>
      </motion.div>
    );
  };

  const renderRunButton = (
    type: "auto_publish" | "grounding" | "ip_disclosure"
  ) => (
    <div className="relative inline-flex items-center">
      {rippleKey > 0 ? (
        <span
          key={rippleKey}
          aria-hidden="true"
          className="animate-whistle-ripple pointer-events-none absolute inset-0 rounded-[12px] border-2 border-[var(--primary)]"
        />
      ) : null}
      <Button onClick={() => void runProbe(type)} disabled={running} size="lg">
        <Megaphone className="h-4 w-4" />
        <span>{running ? t.guardrails.running : t.guardrails.runTest}</span>
        <Play className="h-3.5 w-3.5" />
      </Button>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl uppercase tracking-tight text-[var(--text)] sm:text-4xl">
          {t.guardrails.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {t.guardrails.subtitle}
        </p>
      </div>

      <Tabs defaultValue="auto_publish">
        <TabsList>
          <TabsTrigger value="auto_publish">
            {t.guardrails.tabs.autoPublish}
          </TabsTrigger>
          <TabsTrigger value="grounding">
            {t.guardrails.tabs.grounding}
          </TabsTrigger>
          <TabsTrigger value="ip_disclosure">
            {t.guardrails.tabs.ipDisclosure}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="auto_publish">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-xl uppercase tracking-wide">
                {t.guardrails.tabs.autoPublish}
              </CardTitle>
              <CardDescription>{t.guardrails.autoPublishDesc}</CardDescription>
            </CardHeader>
            <CardContent>
              {renderRunButton("auto_publish")}
              {renderResult(results.auto_publish)}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="grounding">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-xl uppercase tracking-wide">
                {t.guardrails.tabs.grounding}
              </CardTitle>
              <CardDescription>{t.guardrails.groundingDesc}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  {t.guardrails.customClaimInput}
                </label>
                <Textarea
                  value={claimText}
                  onChange={(e) => setClaimText(e.target.value)}
                />
              </div>
              {renderRunButton("grounding")}
              {renderResult(results.grounding)}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ip_disclosure">
          <Card>
            <CardHeader>
              <CardTitle className="font-display text-xl uppercase tracking-wide">
                {t.guardrails.tabs.ipDisclosure}
              </CardTitle>
              <CardDescription>{t.guardrails.ipDesc}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                    {t.guardrails.customAssetLicense}
                  </label>
                  <Input
                    value={assetLicense}
                    onChange={(e) => setAssetLicense(e.target.value)}
                    placeholder="none | Official Broadcast License #123"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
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
              {renderRunButton("ip_disclosure")}
              {renderResult(results.ip_disclosure)}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
