"use client";

import { Database, GitBranch, Lock, ShieldCheck, Workflow } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/studio/page-header";

const WORKFLOWS = [
  {
    name: "match-library",
    endpoint: "/api/library/list & /api/library/import -> N8N_WEBHOOK_BASE_URL/match-library",
    summary:
      "Queries historical fixtures (2022–2024) from API-Football and imports verified football dossiers into public.matches.",
  },
  {
    name: "match-story",
    endpoint: "/api/story/start -> N8N_WEBHOOK_BASE_URL/match-story",
    summary:
      "Extracts chronological match moments, schedules intervals, drafts 6 EN/AR-EG variants, checks compliance via Playbook RAG, and saves AI illustrations into moment-images.",
  },
  {
    name: "moment-revise",
    endpoint: "/api/approvals (changes_requested) -> N8N_WEBHOOK_BASE_URL/moment-revise",
    summary:
      "Applies reviewer feedback (min 3 chars) to revise post variants and regenerate moment assets before re-entering human review.",
  },
  {
    name: "media-desk-chat",
    endpoint: "/api/media-desk/chat -> N8N_WEBHOOK_BASE_URL/media-desk-chat",
    summary:
      "Conversational Media Desk agent that reads imported dossiers and pushes agent.reply cards to /api/n8n/outbox.",
  },
  {
    name: "scheduled-publisher",
    endpoint: "5-minute cron -> /api/n8n/outbox",
    summary:
      "Checks human-approved moments whose scheduled_for timestamp has passed, verifies DB approval triggers, and emits social.post events.",
  },
  {
    name: "playbook-ingest",
    endpoint: "/api/n8n/playbook-ingest -> N8N_WEBHOOK_BASE_URL/playbook-ingest",
    summary:
      "Parses Sponsor Playbook PDFs into pgvector chunks for retrieval-augmented compliance evaluation.",
  },
  {
    name: "guardrail-test",
    endpoint: "/api/n8n/guardrail-test -> N8N_WEBHOOK_BASE_URL/guardrail-test",
    summary:
      "Tests PostgreSQL publish locks, dossier path grounding, and AI-illustration IP disclosure enforcement.",
  },
];

const SCHEMA_TABLES = [
  "public.matches (real API-Football dossier JSON)",
  "public.content_packages (headline, status, rewrite_rounds)",
  "public.package_moments (kind, minute, scheduled_for, image_url)",
  "public.post_variants (x / instagram / linkedin · en / ar-eg)",
  "public.compliance_checks & public.grounded_claims & public.design_briefs",
  "public.approvals (named reviewer sign-off)",
  "public.publish_log (protected by trg_require_human_approval)",
  "public.outbox_events (append-only Realtime stream: social.post, alert, agent.reply)",
  "public.audit_log (immutable activity ledger)",
];

export default function ArchitecturePage() {
  const { t, lang } = useI18n();
  const tr = (en: string, ar: string) => (lang === "ar" ? ar : en);

  return (
    <div className="space-y-6">
      <PageHeader title={t.architecture.title} subtitle={t.architecture.subtitle} />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Workflow className="h-4 w-4 text-[var(--accent)]" />
              <span>{tr("7 n8n Workflows", "7 مسارات عمل n8n")}</span>
            </CardTitle>
            <CardDescription>
              {tr("All webhooks authenticated via x-portal-secret.", "جميع نقاط الاتصال محمية بمفتاح مشترك.")}
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Database className="h-4 w-4 text-[var(--accent)]" />
              <span>Supabase + Realtime + Storage</span>
            </CardTitle>
            <CardDescription>
              {tr("PostgreSQL, pgvector HNSW, and public-read moment-images bucket.", "PostgreSQL مع فهرس pgvector ومستودع الصور.")}
            </CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Lock className="h-4 w-4 text-[var(--accent)]" />
              <span>{tr("Portal-Only Human Gate", "بوابة الاعتماد داخل المنصة")}</span>
            </CardTitle>
            <CardDescription>
              {tr("Zero external chat approvals; named reviewer decisions enforced by DB triggers.", "اعتماد بشري حصري داخل المنصة محمي بمحفزات قاعدة البيانات.")}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <GitBranch className="h-4 w-4 text-[var(--accent)]" />
            <span>{tr("Coordinated n8n workflows", "مسارات عمل n8n المنسقة")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-[var(--border)]">
          {WORKFLOWS.map((wf) => (
            <div key={wf.name} className="space-y-1.5 py-3.5 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-sm font-semibold text-[var(--text)]">{wf.name}</strong>
                <Badge variant="outline" className="font-mono text-[11px]">
                  {wf.endpoint}
                </Badge>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-2)]">{wf.summary}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
            <span>{tr("PostgreSQL Schema & Triggers", "جداول قاعدة البيانات والمحفزات")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {SCHEMA_TABLES.map((tbl) => (
              <li
                key={tbl}
                className="rounded-md border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 font-mono text-xs text-[var(--text-2)]"
              >
                {tbl}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
