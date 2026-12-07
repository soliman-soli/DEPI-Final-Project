"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

import {
  Activity,
  Search,
  PenLine,
  ShieldCheck,
  ImageIcon,
  Check,
  X,
  Lock,
  ArrowUpRight,
  Play,
} from "lucide-react";

import { StatusPill } from "@/components/status-badge";
import type { HydratedPackage } from "@/lib/supabase/types";

interface TacticalSnapshotProps {
  item?: HydratedPackage;
  arabic?: boolean;
}

type AgentId = "research" | "writer" | "editor" | "designer";

export function TacticalSnapshot({
  item,
  arabic = false,
}: TacticalSnapshotProps) {
  const reducedMotion = useReducedMotion();
  const markerId = useId();

  const [selected, setSelected] = useState<AgentId | null>(null);

  const tr = (en: string, ar: string) => arabic ? ar : en;

  const verifiedClaims =
    item?.claims.filter((claim) => claim.verified).length ?? 0;

  const agents = [
    {
      id: "research" as const,
      number: "01",
      name: tr("Researcher", "الباحث"),
      description: tr("Match Intelligence", "بيانات المباراة"),
      icon: Search,
      x: 13,
      y: 48,
      ready: Boolean(item?.match.payload),
      summary: item
        ? tr("Match payload available", "بيانات المباراة متاحة")
        : tr("No record", "لا توجد بيانات"),
      evidence: item ? {
        league: item.match.payload.league,
        source: item.match.payload.verified_source,
        mvp: item.match.payload.mvp,
        verifiedClaims,
      } : null,
    },
    {
      id: "writer" as const,
      number: "02",
      name: tr("Social Writer", "كاتب المحتوى"),
      description: "EN / AR-EG",
      icon: PenLine,
      x: 37,
      y: 20,
      ready: Boolean(item?.variants.length),
      summary: tr(
        `${item?.variants.length ?? 0} content variants`,
        `${item?.variants.length ?? 0} نسخة محتوى`
      ),
      evidence: item?.variants.map((variant) => ({
        platform: variant.platform,
        language: variant.language,
        characters: variant.char_count,
      })),
    },
    {
      id: "editor" as const,
      number: "03",
      name: tr("Compliance Editor", "مراجع الامتثال"),
      description: tr("Sponsor Compliance", "قواعد الراعي"),
      icon: ShieldCheck,
      x: 63,
      y: 68,
      ready: Boolean(item?.compliance),
      summary: item?.compliance
        ? item.compliance.passed
          ? tr("Recorded pass", "نتيجة مسجلة: ناجح")
          : tr("Issues recorded", "توجد مخالفات")
        : tr("No record", "لا توجد بيانات"),
      evidence: item?.compliance,
    },
    {
      id: "designer" as const,
      number: "04",
      name: tr("Designer", "المصمم"),
      description: tr("Visual Brief", "مواصفات التصميم"),
      icon: ImageIcon,
      x: 87,
      y: 43,
      ready: Boolean(item?.briefs.length),
      summary: tr(
        `${item?.briefs.length ?? 0} design briefs`,
        `${item?.briefs.length ?? 0} مواصفات تصميم`
      ),
      evidence: item?.briefs.map((brief) => ({
        platform: brief.platform,
        dimensions: `${brief.width} × ${brief.height}`,
        layout: brief.layout,
      })),
    },
  ];

  const availableCount = agents.filter((agent) => agent.ready).length;

  const selectedAgent = agents.find((agent) => agent.id === selected);

  const rewriteRounds = item?.pkg.rewrite_rounds ?? 0;

  return (
    <section className="tactical-network nexus-dashboard-tactical">

      {/* HEADER */}

      <header className="tactical-header">
        <div>
          <div className="tactical-eyebrow">
            <Activity size={13} />
            NEXUS INTELLIGENCE ENGINE
          </div>

          <h2>
            {tr("AI Tactical Network", "شبكة الذكاء التكتيكية")}
          </h2>

          <p>
            {tr(
              "Latest content package snapshot",
              "ملخص آخر حزمة محتوى"
            )}
            {item ? ` · ${item.match.external_id}` : ""}
          </p>
        </div>

        <div className="tactical-header-actions">

          <span className="tactical-mode">
            <span className="tactical-mode-dot" />
            {tr("PACKAGE SNAPSHOT", "بيانات مسجلة")}
          </span>

          <Link
            href="/run-demo"
            className="nexus-snapshot-launch"
          >
            <Play size={14} />
            {tr("Run Workflow", "تشغيل المسار")}
          </Link>

        </div>
      </header>

      {/* PROGRESS */}

      <div className="tactical-progress">

        <div className="tactical-progress-label">
          <span>
            {tr("Available stage records", "بيانات المراحل المتاحة")}
          </span>

          <strong>{availableCount} / 4</strong>
        </div>

        <div
          className="tactical-progress-track"
          role="progressbar"
          aria-label={tr("Available stage records", "بيانات المراحل المتاحة")}
          aria-valuemin={0}
          aria-valuemax={4}
          aria-valuenow={availableCount}
        >
          <motion.div
            className="tactical-progress-fill"
            initial={false}
            animate={{ width: `${availableCount * 25}%` }}
            transition={{
              duration: reducedMotion ? 0 : 0.65,
              ease: "easeOut",
            }}
          />
        </div>

      </div>

      {/* TACTICAL FOOTBALL PITCH */}

      <div className="tactical-pitch">

        <div className="tactical-pitch-texture" aria-hidden="true" />
        <div className="tactical-pitch-glow" aria-hidden="true" />

        <svg
          className="tactical-pitch-lines"
          viewBox="0 0 1000 500"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <g
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <rect x="24" y="24" width="952" height="452" rx="5" />
            <path d="M500 24V476" />
            <circle cx="500" cy="250" r="78" />
            <circle cx="500" cy="250" r="3" fill="currentColor" />

            <path d="M24 135H165V365H24" />
            <path d="M976 135H835V365H976" />

            <path d="M24 190H75V310H24" />
            <path d="M976 190H925V310H976" />

            <path d="M165 200Q225 250 165 300" />
            <path d="M835 200Q775 250 835 300" />
          </g>
        </svg>

        {/* RECORDED CONNECTIONS */}

        <svg
          className="tactical-connections"
          viewBox="0 0 1000 500"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <marker
              id={markerId}
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="4"
              orient="auto"
            >
              <path
                d="M0 0L7 4L0 8"
                fill="none"
                stroke="#54C6DA"
              />
            </marker>
          </defs>

          {agents.slice(0, -1).map((agent, index) => {
            const next = agents[index + 1];
            const available = agent.ready && next.ready;

            return (
              <path
                key={agent.id}
                d={`M${agent.x * 10} ${agent.y * 5}
                    L${next.x * 10} ${next.y * 5}`}
                fill="none"
                stroke={available ? "#65DDA1" : "#54C6DA"}
                strokeWidth={available ? 2 : 1.5}
                strokeOpacity={available ? 0.65 : 0.25}
                strokeDasharray={available ? undefined : "6 8"}
              />
            );
          })}

          {rewriteRounds > 0 && (
            <g>
              <path
                d="M610 315Q550 30 390 90"
                fill="none"
                stroke="#54C6DA"
                strokeWidth="1.5"
                strokeOpacity="0.5"
                strokeDasharray="5 7"
                markerEnd={`url(#${markerId})`}
              />

              <text
                x="520"
                y="120"
                textAnchor="middle"
                fill="#54C6DA"
                fontSize="11"
              >
                RECORDED REWRITE ×{rewriteRounds}
              </text>
            </g>
          )}
        </svg>

        {/* AGENT NODES */}

        {agents.map((agent) => {
          const Icon = agent.icon;

          const hasComplianceIssues =
            agent.id === "editor" &&
            item?.compliance?.passed === false;

          const color = hasComplianceIssues
            ? "#EF7777"
            : agent.ready
              ? "#65DDA1"
              : "#A8BEC5";

          return (
            <div
              key={agent.id}
              className="tactical-node-position"
              style={{
                left: `${agent.x}%`,
                top: `${agent.y}%`,
              }}
            >
              <motion.button
                type="button"
                className={[
                  "tactical-agent",
                  agent.ready
                    ? "tactical-agent-done"
                    : "tactical-agent-unknown",
                  hasComplianceIssues ? "tactical-agent-blocked" : "",
                  selected === agent.id ? "tactical-selected" : "",
                ].join(" ")}
                style={{
                  "--agent-color": color,
                } as React.CSSProperties}
                whileHover={reducedMotion ? undefined : { scale: 1.07 }}
                whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                transition={{ duration: reducedMotion ? 0 : 0.3 }}
                onClick={() =>
                  setSelected((previous) =>
                    previous === agent.id ? null : agent.id
                  )
                }
                aria-label={`${agent.name}: ${agent.summary}`}
                aria-pressed={selected === agent.id}
              >
                <div className="tactical-agent-orb">

                  <span className="tactical-orb-ring" />

                  <span className="tactical-agent-number">
                    {agent.number}
                  </span>

                  <Icon
                    size={25}
                    className="tactical-agent-icon"
                  />

                  {agent.ready && (
                    <span className="tactical-status-icon">
                      {hasComplianceIssues
                        ? <X size={11} />
                        : <Check size={11} />}
                    </span>
                  )}

                </div>

                <span className="tactical-agent-name">
                  {agent.name}
                </span>

                <span className="tactical-agent-description">
                  {agent.description}
                </span>

                <span className="tactical-agent-status">
                  <span />
                  {agent.summary}
                </span>

              </motion.button>
            </div>
          );
        })}

        <div className="tactical-pitch-caption">
          MATCHDAY / PACKAGE SNAPSHOT
        </div>

        <div className="tactical-pitch-count">
          {availableCount} RECORDS AVAILABLE
        </div>

      </div>

      {/* RECORDED METRICS */}

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">

        {[
          {
            label: tr("Content Variants", "نسخ المحتوى"),
            value: item?.variants.length ?? "—",
          },
          {
            label: tr("Verified Claims", "الحقائق الموثقة"),
            value: item ? verifiedClaims : "—",
          },
          {
            label: tr("Design Briefs", "مواصفات التصميم"),
            value: item?.briefs.length ?? "—",
          },
          {
            label: tr("Recorded Rewrites", "التعديلات المسجلة"),
            value: item?.pkg.rewrite_rounds ?? "—",
          },
        ].map((metric) => (
          <div key={metric.label} className="nexus-snapshot-metric">
            <p>{metric.label}</p>
            <strong>{metric.value}</strong>
          </div>
        ))}

      </div>

      {/* AGENT DETAILS */}

      <AnimatePresence>
        {selectedAgent && (
          <motion.div
            key={selectedAgent.id}
            className="tactical-agent-details"
            initial={reducedMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
          >
            <div className="tactical-details-header">

              <div>
                <h3>{selectedAgent.name}</h3>
                <p>{selectedAgent.summary}</p>
              </div>

              <button
                type="button"
                className="tactical-icon-button"
                aria-label={tr("Close details", "إغلاق التفاصيل")}
                onClick={() => setSelected(null)}
              >
                <X size={16} />
              </button>

            </div>

            {selectedAgent.evidence ? (
              <pre className="tactical-evidence" dir="ltr">
                {JSON.stringify(selectedAgent.evidence, null, 2)}
              </pre>
            ) : (
              <p className="tactical-empty-details">
                {tr("No data available.", "لا توجد بيانات متاحة.")}
              </p>
            )}

          </motion.div>
        )}
      </AnimatePresence>

      {/* APPROVAL STATUS */}

      <footer className="tactical-footer">

        <div className="tactical-approval-gate">

          <div className="tactical-lock-icon">
            <Lock size={17} />
          </div>

          <div>
            <strong>
              {tr("Human Approval Gate", "الموافقة البشرية")}
            </strong>

            <p>
              {tr(
                "Publishing requires human sign-off.",
                "النشر يتطلب موافقة بشرية."
              )}
            </p>
          </div>

          {item && <StatusPill status={item.pkg.status} />}

        </div>

        {item ? (
          <Link
            href={`/approvals?package=${encodeURIComponent(item.pkg.id)}`}
            className="nexus-snapshot-launch"
          >
            {tr("View Package", "عرض الحزمة")}
            <ArrowUpRight size={14} />
          </Link>
        ) : (
          <Link href="/run-demo" className="nexus-snapshot-launch">
            {tr("Run Demo", "تشغيل تجربة")}
            <Play size={14} />
          </Link>
        )}

      </footer>

    </section>
  );
}