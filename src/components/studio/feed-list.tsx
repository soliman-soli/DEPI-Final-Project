import React from "react";
import Link from "next/link";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { AuditLogRecord } from "@/lib/supabase/types";

interface FeedListProps {
  items: AuditLogRecord[];
  title: string;
  headerTag?: string;
  footerLabel?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  emptyMessage?: string;
  maxItems?: number;
}

function formatRelativeTime(iso: string): string {
  const diffMin = Math.max(
    1,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000),
  );
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.round(diffHr / 24)}d ago`;
}

function resolveWorkflowSource(ev: AuditLogRecord): {
  tag: string;
  dotColor: string;
  textColor: string;
} {
  const actor = ev.actor.toLowerCase();
  const action = ev.action.toLowerCase();

  if (action.includes("guardrail1") || action.includes("blocked")) {
    return {
      tag: "DB Trigger · G1",
      dotColor: "bg-[var(--danger)]",
      textColor: "text-[var(--danger-text)]",
    };
  }
  if (action.includes("guardrail")) {
    return {
      tag: "Guardrail Lab",
      dotColor: "bg-[var(--warning)]",
      textColor: "text-[var(--warning-text)]",
    };
  }
  if (action === "social.post" || action.includes("publish")) {
    return {
      tag: "Publisher",
      dotColor: "bg-[var(--success)]",
      textColor: "text-[var(--success-text)]",
    };
  }
  if (action === "agent.reply" || action === "alert") {
    return {
      tag: action === "agent.reply" ? "Media Desk" : "Outbox Alert",
      dotColor: "bg-[var(--info)]",
      textColor: "text-[var(--info-text)]",
    };
  }
  if (action.includes("playbook") || actor.includes("playbook")) {
    return {
      tag: "Playbook RAG",
      dotColor: "bg-[var(--info)]",
      textColor: "text-[var(--info-text)]",
    };
  }
  if (action.includes("approval") || action.includes("variant")) {
    return {
      tag: "Portal Sign-off",
      dotColor: "bg-[var(--accent)]",
      textColor: "text-[var(--accent)]",
    };
  }
  return {
    tag: "Match Story",
    dotColor: "bg-[var(--info)]",
    textColor: "text-[var(--info-text)]",
  };
}

function formatFeedDescription(ev: AuditLogRecord): string {
  const entityShort = ev.entity_id ? ` (${ev.entity_id.slice(0, 8)})` : "";
  return `${ev.actor} — ${ev.action.replace(/\./g, " · ")}${entityShort}`;
}

export function FeedList({
  items,
  title,
  headerTag = "n8n + DB",
  footerLabel = "Audit log & outbox",
  viewAllHref = "",
  viewAllLabel = "View all",
  emptyMessage = "No activity recorded yet.",
  maxItems = 5,
}: FeedListProps) {
  const visible = items.slice(0, maxItems);

  return (
    <Card className="flex flex-col overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-[var(--border)] py-3.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
          <CardTitle>{title}</CardTitle>
        </div>
        <span className="font-mono text-[11px] text-[var(--text-3)]">
          {headerTag}
        </span>
      </CardHeader>

      <div className="flex-1">
        {visible.length === 0 ? (
          <p className="px-4 py-8 text-center text-[13px] text-[var(--text-3)]">
            {emptyMessage}
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {visible.map((ev) => {
              const source = resolveWorkflowSource(ev);
              return (
                <li
                  key={ev.id}
                  className="space-y-1 px-4 py-3 transition-colors hover:bg-[var(--hover)]"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={cn("inline-flex items-center gap-1.5 font-medium", source.textColor)}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", source.dotColor)} />
                      <span>{source.tag}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[var(--text-3)]">
                      {formatRelativeTime(ev.at)}
                    </span>
                  </div>
                  <p className="truncate text-[12.5px] leading-snug text-[var(--text-2)]">
                    {formatFeedDescription(ev)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--canvas)] px-4 py-2.5 text-[11px] text-[var(--text-3)]">
        <span>{footerLabel}</span>
        {viewAllHref ? (<Link
          href={viewAllHref}
          className="font-medium text-[var(--accent)] hover:underline"
        >
          {viewAllLabel} →
        </Link>) : null}
      </div>
    </Card>
  );
}
