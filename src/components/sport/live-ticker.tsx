"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Radio } from "lucide-react";
import { useRealtimeFeed } from "@/hooks/use-realtime-feed";
import { useI18n } from "@/lib/i18n/context";
import type { ContentPackageRecord, MatchRecord } from "@/lib/supabase/types";

interface TickerItem {
  id: string;
  tag: string;
  text: string;
  tone: "emerald" | "amber" | "rose";
}

export function LiveTicker() {
  const { lang } = useI18n();
  const [items, setItems] = useState<TickerItem[]>([
    {
      id: "init-1",
      tag: "FINAL",
      text: "T1 2-1 Gen.G • MVP Faker (11/2/19)",
      tone: "emerald",
    },
    {
      id: "init-2",
      tag: "VAR REVIEW",
      text: "G2 Esports 2-0 Fnatic • Package in Review",
      tone: "amber",
    },
    {
      id: "init-3",
      tag: "REFEREE",
      text: "Zero Auto-Publishing Guardrail Active",
      tone: "rose",
    },
  ]);

  const loadTicker = useCallback(async () => {
    try {
      const [mRes, dRes] = await Promise.all([
        fetch("/api/matches", { cache: "no-store" }),
        fetch("/api/dashboard", { cache: "no-store" }),
      ]);
      if (!mRes.ok || !dRes.ok) return;
      const mJson = (await mRes.json()) as {
        items?: Array<{ match: MatchRecord; pkg: ContentPackageRecord | null }>;
      };
      const dJson = (await dRes.json()) as {
        kpis?: {
          approvedCount: number;
          complianceCatches: number;
          matchesProcessed: number;
        };
      };

      const built: TickerItem[] = [];
      for (const entry of (mJson.items ?? []).slice(0, 4)) {
        const { home, away } = entry.match.payload.teams;
        const status = entry.pkg?.status ?? "drafting";
        built.push({
          id: entry.match.id,
          tag:
            status === "published" || status === "approved"
              ? "FINAL"
              : status === "in_review"
                ? "VAR REVIEW"
                : status.toUpperCase().replace("_", " "),
          text: `${home.name} ${home.score}-${away.score} ${away.name} • MVP ${entry.match.payload.mvp.player}`,
          tone:
            status === "published" || status === "approved"
              ? "emerald"
              : status === "changes_requested" || status === "rejected"
                ? "rose"
                : "amber",
        });
      }

      if (dJson.kpis) {
        built.push({
          id: "kpi-approved",
          tag: lang === "ar" ? "معتمد" : "APPROVED",
          text: `${dJson.kpis.approvedCount} ${lang === "ar" ? "باقة معتمدة" : "PACKAGES CLEARED"}`,
          tone: "emerald",
        });
        built.push({
          id: "kpi-blocks",
          tag: lang === "ar" ? "تحكيم" : "GUARDRAIL CATCHES",
          text: `${dJson.kpis.complianceCatches} ${lang === "ar" ? "تنبيهات تحكيم" : "REFEREE FLAGS"}`,
          tone: "rose",
        });
      }

      if (built.length > 0) {
        setItems(built);
      }
    } catch {
      // Keep fallback ticker items silently
    }
  }, [lang]);

  useEffect(() => {
    void loadTicker();
  }, [loadTicker]);

  useRealtimeFeed(loadTicker);

  const repeated = [...items, ...items];

  return (
    <div className="ticker-wrap relative w-full overflow-hidden border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--surface)_92%,var(--primary)_8%)] py-1.5 text-xs">
      <div className="animate-ticker flex items-center gap-6 whitespace-nowrap px-4">
        {repeated.map((item, index) => (
          <div
            key={`${item.id}-${index}`}
            className="inline-flex items-center gap-2 font-mono tabular-nums"
          >
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider ${
                item.tone === "rose"
                  ? "bg-[color-mix(in_srgb,var(--danger)_18%,transparent)] text-[var(--danger)]"
                  : item.tone === "amber"
                    ? "bg-[color-mix(in_srgb,var(--warning)_20%,transparent)] text-[var(--warning)]"
                    : "bg-[color-mix(in_srgb,var(--primary)_18%,transparent)] text-[var(--primary)]"
              }`}
            >
              {item.tone === "rose" ? (
                <Radio className="h-2.5 w-2.5 animate-pulse" />
              ) : null}
              {item.tag}
            </span>
            <span className="text-[var(--text)]">{item.text}</span>
            <span className="text-[var(--border)]" aria-hidden="true">
              |
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
