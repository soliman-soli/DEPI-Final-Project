"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, GitBranch } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface WorkflowNode {
  id: string;
  code: string;
  title: string;
  lane: "n8n" | "Supabase" | "Slack" | "Portal";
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
    lane: "n8n",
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
    lane: "n8n",
    trigger: "Sub-workflow from WF1",
    summary:
      "Runs Stats Researcher -> Bilingual Writer (EN + AR-EG) -> Compliance Editor (RAG) -> Designer Brief -> Fair Play Validator (max 2 rewrite loops).",
    tables: [
      "content_packages",
      "post_variants",
      "compliance_checks",
      "grounded_claims",
      "design_briefs",
    ],
    guardrails: ["Rule 2: Fact Grounding", "Rule 3: IP/AI Disclosure"],
  },
  {
    id: "wf3",
    code: "WF3",
    title: "Slack Approval Handler",
    lane: "Slack",
    trigger: "Slack Interactive Button Payload",
    summary:
      "Captures human VAR Approve / Request Changes / Reject actions in Slack and mirrors them to approvals and content_packages.",
    tables: ["approvals", "content_packages", "audit_log"],
    guardrails: ["Rule 1: Named VAR Sign-off"],
  },
  {
    id: "wf4",
    code: "WF4",
    title: "Scheduled Publisher",
    lane: "Supabase",
    trigger: "Cron every 15 minutes",
    summary:
      "Queries ONLY content_packages with status='approved' and valid approvals row, publishes to social channels, and writes publish_log.",
    tables: ["content_packages", "approvals", "publish_log", "audit_log"],
    guardrails: ["Rule 1: DB Trigger Enforcement"],
  },
  {
    id: "wf5",
    code: "WF5",
    title: "Weekly Proof PDF",
    lane: "Portal",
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
    lane: "Supabase",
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
    lane: "Slack",
    trigger: "Slack @mention / Thread Event",
    summary:
      "Conversational media manager assistant in Slack threads for drafting ad-hoc match updates and routing them through VAR approval.",
    tables: ["matches", "sponsors", "approvals", "audit_log"],
    guardrails: ["Zero Auto-Publish", "Fact Grounding"],
  },
];

const FLOW_LAYERS = ["n8n", "Supabase", "Slack", "Portal"] as const;

export default function ArchitecturePage() {
  const { t } = useI18n();
  const prefersReduced = useReducedMotion();
  const [selectedId, setSelectedId] = useState<string>("wf1");

  const selected =
    WORKFLOWS.find((w) => w.id === selectedId) ?? WORKFLOWS[0];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl uppercase tracking-tight text-[var(--text)] sm:text-4xl">
          {t.architecture.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {t.architecture.subtitle}
        </p>
      </div>

      {/* Broadcast Flow Spine: n8n -> Supabase -> Slack -> Portal */}
      <div className="relative overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--surface)] p-6">
        <div
          aria-hidden="true"
          className="pitch-grid-bg pointer-events-none absolute inset-0 opacity-45"
        />

        {/* Animated Dashed Flow Header */}
        <div className="relative z-10 mb-6 flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          {FLOW_LAYERS.map((layer, idx) => (
            <React.Fragment key={layer}>
              <div className="rounded-full border border-[var(--primary)]/40 bg-[var(--bg)]/90 px-4 py-1.5 font-display text-sm uppercase tracking-wider text-[var(--primary)] shadow-xs">
                {layer}
              </div>
              {idx < FLOW_LAYERS.length - 1 ? (
                <div className="flex items-center gap-1 text-[var(--primary)]">
                  <motion.div
                    aria-hidden="true"
                    className="h-0.5 w-8 border-t-2 border-dashed border-[var(--primary)]"
                    animate={
                      prefersReduced ? undefined : { opacity: [0.4, 1, 0.4] }
                    }
                    transition={{ duration: 1.8, repeat: Infinity }}
                  />
                  <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                </div>
              ) : null}
            </React.Fragment>
          ))}
        </div>

        {/* Tactics Nodes */}
        <div className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {WORKFLOWS.map((wf) => {
            const active = wf.id === selectedId;
            return (
              <button
                key={wf.id}
                type="button"
                onClick={() => setSelectedId(wf.id)}
                className={`flex flex-col items-start gap-2 rounded-[16px] border p-4 text-start transition-all cursor-pointer ${
                  active
                    ? "border-[var(--primary)] bg-[color-mix(in_srgb,var(--primary)_12%,var(--surface))] emerald-glow -translate-y-0.5"
                    : "border-[var(--border)] bg-[var(--bg)]/90 hover:border-[var(--primary)]/50"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="rounded-full bg-[var(--primary)] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                    {wf.code}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--muted)]">
                    {wf.lane}
                  </span>
                </div>
                <div className="font-display text-base uppercase tracking-wide text-[var(--text)]">
                  {wf.title}
                </div>
                <div className="text-[11px] text-[var(--muted)] line-clamp-2">
                  {wf.trigger}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Tactics Detail Card */}
      <Card className="emerald-glow">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="font-display flex items-center gap-2 text-2xl uppercase tracking-wide">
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
          <div className="rounded-[14px] border border-[var(--border)] bg-[var(--bg)] p-4">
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

          <div className="rounded-[14px] border border-[var(--border)] bg-[var(--bg)] p-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Enforced Referee Rules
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
