"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface WorkflowSpec {
  id: string;
  index: string;
  name: string;
  column: "n8n" | "Supabase" | "Slack" | "Portal";
  triggers: string;
  steps: string;
  tables: string[];
}

const WORKFLOWS: WorkflowSpec[] = [
  {
    id: "studio-pipeline",
    index: "01",
    name: "Studio Pipeline",
    column: "n8n",
    triggers: "Match-end webhook, Content Calendar sheet (every 5 min), revise webhook",
    steps:
      "Match upsert -> sponsor rules + playbook retrieval -> Researcher -> Writer (EN + Egyptian Arabic) -> Compliance Editor -> Validator (character limits, banned words, number grounding; max 2 rewrite rounds then human escalation) -> Designer Brief with IP/AI disclosure gate -> save -> send to Slack for approval.",
    tables: [
      "matches",
      "content_packages",
      "post_variants",
      "compliance_checks",
      "grounded_claims",
      "design_briefs",
      "audit_log",
    ],
  },
  {
    id: "slack-interactions",
    index: "02",
    name: "Slack Interactions",
    column: "Slack",
    triggers: "Approve / Request Changes / Reject buttons",
    steps:
      "Records the reviewer's real name and decision timestamp. Request Changes re-runs the Studio Pipeline with the reviewer's feedback.",
    tables: ["approvals", "content_packages", "audit_log"],
  },
  {
    id: "scheduled-jobs",
    index: "03",
    name: "Scheduled Jobs and Guardrail Tests",
    column: "Supabase",
    triggers: "Hourly publisher, Mondays 08:00 proof job, Guardrails test webhook",
    steps:
      "Hourly publisher publishes only packages with a named human approval. Weekly job compiles the Sponsor Deliverables Proof PDF every Monday at 08:00. Guardrail test webhook validates enforcement on demand.",
    tables: ["publish_log", "sponsor_reports"],
  },
  {
    id: "slack-media-desk",
    index: "04",
    name: "Slack Media Desk Agent",
    column: "Slack",
    triggers: "Manager @mentions the bot",
    steps:
      "Agent invokes tools (match data, sponsor rules, playbook search, draft validator), drafts copy in-thread, and posts Approve / Request changes / Reject buttons in the same thread.",
    tables: ["matches", "sponsors", "approvals", "audit_log"],
  },
  {
    id: "playbook-ingestion",
    index: "05",
    name: "Playbook Ingestion",
    column: "Portal",
    triggers: "Playbook PDF upload",
    steps:
      "Upload PDF -> extract text -> chunk -> embed -> store in pgvector; run once per playbook update.",
    tables: ["playbook_chunks", "storage.playbooks"],
  },
];

const COLUMNS = ["n8n", "Supabase", "Slack", "Portal"] as const;

export default function ArchitecturePage() {
  const { t } = useI18n();
  const [selectedId, setSelectedId] = useState<string>(WORKFLOWS[0].id);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const selected =
    WORKFLOWS.find((w) => w.id === selectedId) ?? WORKFLOWS[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            {t.architecture.title}
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-2)]">
            {t.architecture.subtitle}
          </p>
        </div>
        <Badge variant="outline" className="font-mono">
          5 workflows
        </Badge>
      </div>

      {/* Clean 4-Column Flow Diagram: n8n -> Supabase -> Slack -> Portal */}
      <Card className="p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          {COLUMNS.map((col, colIdx) => {
            const colWorkflows = WORKFLOWS.filter((w) => w.column === col);
            return (
              <div key={col} className="relative flex flex-col gap-3">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                  <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-2)]">
                    {col}
                  </span>
                  {colIdx < COLUMNS.length - 1 ? (
                    <span className="hidden items-center gap-1 text-[var(--text-3)] md:inline-flex">
                      <span
                        className={cn(
                          "h-px w-6 border-t border-dashed border-[var(--border-strong)] transition-colors",
                          hoveredId || selectedId ? "border-[var(--primary)]" : ""
                        )}
                      />
                      <ArrowRight className="h-3 w-3 rtl:rotate-180" />
                    </span>
                  ) : null}
                </div>

                <div className="space-y-2">
                  {colWorkflows.map((wf) => {
                    const active = wf.id === selectedId;
                    return (
                      <button
                        key={wf.id}
                        type="button"
                        onClick={() => setSelectedId(wf.id)}
                        onMouseEnter={() => setHoveredId(wf.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className={cn(
                          "w-full rounded-[8px] border p-3 text-start transition-colors cursor-pointer",
                          active
                            ? "border-[var(--primary)] bg-[var(--hover)]"
                            : "border-[var(--border)] bg-[var(--canvas)] hover:border-[var(--border-strong)] hover:bg-[var(--hover)]"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-[var(--text-3)]">
                            {wf.index}
                          </span>
                          {active ? (
                            <span className="h-1.5 w-1.5 rounded-full bg-[var(--primary)]" />
                          ) : null}
                        </div>
                        <div className="mt-1 text-[13px] font-medium text-[var(--text)]">
                          {wf.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Workflow List & Detail Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="overflow-hidden lg:col-span-4">
          <div className="divide-y divide-[var(--border)]">
            {WORKFLOWS.map((wf) => {
              const active = wf.id === selectedId;
              return (
                <button
                  key={wf.id}
                  type="button"
                  onClick={() => setSelectedId(wf.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 px-4 py-3 text-start text-[13px] transition-colors cursor-pointer",
                    active
                      ? "bg-[var(--hover)] font-medium text-[var(--text)]"
                      : "text-[var(--text-2)] hover:bg-[var(--hover)] hover:text-[var(--text)]"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] text-[var(--text-3)]">
                      {wf.index}
                    </span>
                    <span>{wf.name}</span>
                  </div>
                  <Badge variant="outline" className="text-[11px]">
                    {wf.column}
                  </Badge>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader className="border-b border-[var(--border)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-base">
                {selected.index} · {selected.name}
              </CardTitle>
              <Badge variant="primary" dotColor="primary">
                {selected.column}
              </Badge>
            </div>
            <CardDescription className="pt-1 font-mono text-[12px]">
              Triggers: {selected.triggers}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <p className="text-[13px] leading-relaxed text-[var(--text-2)]">
              {selected.steps}
            </p>
            <div className="space-y-2">
              <div className="text-[12px] font-medium text-[var(--text-2)]">
                Tables
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selected.tables.map((tbl) => (
                  <Badge key={tbl} variant="outline" className="font-mono">
                    {tbl}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
