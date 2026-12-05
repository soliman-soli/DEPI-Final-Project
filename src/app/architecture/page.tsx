"use client";

import React, { useState } from "react";
import { GitBranch } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { StepperFlow, type StepItem } from "@/components/react-bits/stepper-flow";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface WorkflowNode {
  id: string;
  code: string;
  title: string;
  trigger: string;
  summary: string;
  tables: string[];
  guardrails: string[];
}

const WORKFLOWS: WorkflowNode[] = [
  {
    id: "wf1",
    code: "WF1",
    title: "Match Intake",
    trigger: "Webhook POST (x-portal-secret)",
    summary:
      "Validates official match payload schema, persists raw telemetry to matches, and invokes WF2 Studio Pipeline.",
    tables: ["matches", "audit_log"],
    guardrails: ["Schema Validation", "Source Verification"],
  },
  {
    id: "wf2",
    code: "WF2",
    title: "Studio Pipeline",
    trigger: "Sub-workflow from WF1",
    summary:
      "Runs Stats Researcher -> Bilingual Writer (EN + AR-EG) -> Compliance Editor (RAG) -> Designer Brief -> Code Validator (max 2 rewrite loops).",
    tables: [
      "content_packages",
      "post_variants",
      "compliance_checks",
      "grounded_claims",
      "design_briefs",
    ],
    guardrails: ["Guardrail 2: Fact Grounding", "Guardrail 3: IP/AI Disclosure"],
  },
  {
    id: "wf3",
    code: "WF3",
    title: "Slack Approval Handler",
    trigger: "Slack Interactive Button Payload",
    summary:
      "Captures human reviewer Approve / Request Changes / Reject actions in Slack and mirrors them to approvals and content_packages.",
    tables: ["approvals", "content_packages", "audit_log"],
    guardrails: ["Guardrail 1: Named Human Sign-off"],
  },
  {
    id: "wf4",
    code: "WF4",
    title: "Scheduled Publisher",
    trigger: "Cron every 15 minutes",
    summary:
      "Queries ONLY content_packages with status='approved' and valid approvals row, publishes to social channels, and writes publish_log.",
    tables: ["content_packages", "approvals", "publish_log", "audit_log"],
    guardrails: ["Guardrail 1: DB Trigger Enforcement"],
  },
  {
    id: "wf5",
    code: "WF5",
    title: "Weekly Proof PDF",
    trigger: "Cron Monday 08:00 UTC",
    summary:
      "Aggregates published posts per sponsor from publish_log, compiles Weekly Sponsor Deliverables Proof PDF, and uploads to Supabase Storage.",
    tables: ["publish_log", "sponsors", "storage.reports"],
    guardrails: ["Published-Only Verification"],
  },
  {
    id: "wf6",
    code: "WF6",
    title: "Playbook Ingestion",
    trigger: "Webhook POST from /playbook",
    summary:
      "Downloads Sponsor Playbook PDF from Supabase Storage, splits into semantic chunks, generates 1536-dim embeddings, and upserts to pgvector.",
    tables: ["playbook_chunks", "storage.playbooks", "audit_log"],
    guardrails: ["Sponsor-Scoped RAG Isolation"],
  },
  {
    id: "wf7",
    code: "WF7",
    title: "Slack Media Desk Agent",
    trigger: "Slack @mention / Thread Event",
    summary:
      "Conversational media manager assistant in Slack threads for drafting ad-hoc match updates and routing them through human approval.",
    tables: ["matches", "sponsors", "approvals", "audit_log"],
    guardrails: ["Zero Auto-Publish", "Fact Grounding"],
  },
];

export default function ArchitecturePage() {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<string>("wf1");

  const selected =
    WORKFLOWS.find((w) => w.id === selectedId) ?? WORKFLOWS[0];

  const steps: StepItem[] = WORKFLOWS.map((wf) => ({
    id: wf.id,
    title: wf.title,
    subtitle: wf.trigger,
    status: wf.id === selectedId ? "active" : "done",
    badge: wf.code,
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--text)]">
          {t.architecture.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {t.architecture.subtitle}
        </p>
      </div>

      <StepperFlow
        steps={steps}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />

      <Card className="emerald-glow">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-xl">
              <GitBranch className="h-5 w-5 text-[var(--primary)]" />
              <span>
                {selected.code}: {selected.title}
              </span>
            </CardTitle>
            <Badge variant="accent" className="font-mono">
              {selected.trigger}
            </Badge>
          </div>
          <CardDescription className="pt-2 text-sm leading-relaxed text-[var(--text)]">
            {selected.summary}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Supabase Tables & Storage
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selected.tables.map((tbl) => (
                <Badge key={tbl} variant="outline" className="font-mono">
                  {tbl}
                </Badge>
              ))}
            </div>
          </div>

          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Enforced Guardrails
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selected.guardrails.map((g) => (
                <Badge key={g} variant="default">
                  {g}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
