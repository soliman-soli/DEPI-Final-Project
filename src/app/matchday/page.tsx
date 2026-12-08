
"use client";

import { Suspense, useId } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";

import {
  Activity,
  ArrowUpRight,
  Library,
  Sparkles,
  Trophy,
  ShieldCheck,
  ChevronRight,
} from "lucide-react";

import { useI18n } from "@/lib/i18n/context";

import LibraryPanel from "./components/library-panel";
import StoryPanel from "./components/story-panel";
import MatchesPanel from "./components/matches-panel";

import MatchdayEffects from "./matchday-effects";

import "./matchday.css";

type StudioTab = "library" | "story" | "matches";


/* ==========================================
   DECORATIVE FOOTBALL PITCH

   This visualization is decorative.
   Actual workflow status remains inside
   the StoryPanel TacticalNetwork.
   ========================================== */

function HeroPitch() {
  const reducedMotion = useReducedMotion();
  const gradientId = useId();
  const glowId = useId();

  const nodes = [
    { x: 60, y: 105 },
    { x: 145, y: 48 },
    { x: 145, y: 162 },
    { x: 240, y: 105 },
    { x: 330, y: 48 },
    { x: 330, y: 162 },
    { x: 420, y: 105 },
  ];

  return (
    <div
      className="nms-pitch-decoration"
      aria-hidden="true"
    >
      <div className="nms-pitch-halo" />

      <motion.svg
        viewBox="0 0 480 210"
        className="nms-pitch-svg"
        initial={
          reducedMotion
            ? false
            : {
                opacity: 0,
                scale: 0.95,
              }
        }
        animate={{
          opacity: 1,
          scale: 1,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.8,
        }}
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="0"
            y1="0"
            x2="1"
            y2="1"
          >
            <stop
              offset="0%"
              stopColor="#164f42"
            />

            <stop
              offset="100%"
              stopColor="#062823"
            />
          </linearGradient>

          <radialGradient id={glowId}>
            <stop
              offset="0%"
              stopColor="#38D9F5"
              stopOpacity="0.4"
            />

            <stop
              offset="100%"
              stopColor="#38D9F5"
              stopOpacity="0"
            />
          </radialGradient>
        </defs>

        {/* FOOTBALL FIELD */}

        <rect
          x="10"
          y="10"
          width="460"
          height="190"
          rx="10"
          fill={`url(#${gradientId})`}
          stroke="#76F5CF"
          strokeOpacity="0.4"
        />

        {Array.from({ length: 10 }).map(
          (_, index) => (
            <rect
              key={index}
              x={11 + index * 46}
              y="11"
              width="23"
              height="188"
              fill="#76F5CF"
              opacity="0.035"
            />
          )
        )}

        <g
          stroke="#9CE8D3"
          strokeOpacity="0.4"
          strokeWidth="1.2"
          fill="none"
        >
          <rect
            x="20"
            y="20"
            width="440"
            height="170"
            rx="2"
          />

          <path d="M240 20V190" />

          <circle
            cx="240"
            cy="105"
            r="33"
          />

          <path d="M20 55H88V155H20" />

          <path d="M460 55H392V155H460" />

          <path d="M20 78H43V132H20" />

          <path d="M460 78H437V132H460" />

          <path d="M20 89H10V121H20" />

          <path d="M460 89H470V121H460" />
        </g>

        {/* NETWORK CONNECTIONS */}

        <path
          className="nms-pitch-connection"
          d="
            M60 105
            L145 48
            L240 105
            L330 48
            L420 105
            L330 162
            L240 105
            L145 162
            Z
          "
          fill="none"
          stroke="#38D9F5"
          strokeWidth="1.5"
          strokeDasharray="5 7"
          opacity="0.65"
        />

        {/* NETWORK NODES */}

        {nodes.map((node, index) => (
          <g key={index}>
            <circle
              cx={node.x}
              cy={node.y}
              r="25"
              fill={`url(#${glowId})`}
            />

            <circle
              cx={node.x}
              cy={node.y}
              r="10"
              fill="#103D40"
              stroke="#38D9F5"
              strokeOpacity="0.8"
            />

            <circle
              cx={node.x}
              cy={node.y}
              r="4"
              fill="#76F5CF"
              className="nms-pitch-node"
              style={{
                animationDelay: `${index * 0.35}s`,
              }}
            />
          </g>
        ))}

      </motion.svg>

      <div className="nms-pitch-caption">
        <Activity size={11} />

        FOOTBALL INTELLIGENCE
      </div>
    </div>
  );
}


/* ==========================================
   MATCHDAY STUDIO
   ========================================== */

function MatchdayStudio() {
  const { lang } = useI18n();

  const arabic = lang === "ar";

  const searchParams = useSearchParams();

  const reducedMotion = useReducedMotion();

  const requestedTab = searchParams.get("tab");

  const activeTab: StudioTab =
    requestedTab === "story" ||
    requestedTab === "matches"
      ? requestedTab
      : "library";


  const tabs = [
    {
      id: "library" as const,
      icon: Library,

      title: arabic
        ? "استكشاف المباريات"
        : "Explore Matches",

      description: arabic
        ? "البحث والاستيراد"
        : "Discover & import",
    },

    {
      id: "story" as const,
      icon: Sparkles,

      title: arabic
        ? "إنشاء القصة"
        : "Story Builder",

      description: arabic
        ? "إنشاء المحتوى"
        : "Generate content",
    },

    {
      id: "matches" as const,
      icon: Trophy,

      title: arabic
        ? "مبارياتي"
        : "My Matches",

      description: arabic
        ? "إدارة المباريات"
        : "Manage matches",
    },
  ];


  function getTabHref(tab: StudioTab) {
    const params = new URLSearchParams(
      searchParams.toString()
    );

    params.set("tab", tab);

    return `/matchday?${params.toString()}`;
  }


  return (
    <main
      className="nms-studio"
      dir={arabic ? "rtl" : "ltr"}
    >
      <MatchdayEffects />


      {/* ======================================
          COMPACT CINEMATIC HERO
          ====================================== */}

      <motion.section
        className="nms-hero"
        initial={
          reducedMotion
            ? false
            : {
                opacity: 0,
                y: 12,
              }
        }
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: reducedMotion ? 0 : 0.5,
        }}
      >
        <div
          className="nms-hero-image"
          aria-hidden="true"
        />

        <div
          className="nms-hero-overlay"
          aria-hidden="true"
        />

        <div
          className="nms-hero-scan"
          aria-hidden="true"
        />


        <div className="nms-hero-content">

          <motion.div
            className="nms-eyebrow"
            initial={
              reducedMotion
                ? false
                : { opacity: 0, y: 6 }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              delay: reducedMotion ? 0 : 0.1,
            }}
          >
            <Activity size={13} />

            NEXUS FOOTBALL INTELLIGENCE
          </motion.div>


          <motion.h1
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: 10,
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              delay: reducedMotion ? 0 : 0.15,
            }}
          >
            {arabic ? "استوديو" : "Matchday"}

            {" "}

            <span>
              {arabic ? "يوم المباراة" : "Studio"}
            </span>
          </motion.h1>


          <p>
            {arabic
              ? "استورد المباريات، أنشئ المحتوى، وتابع كل مراحل العمل من مكان واحد."
              : "Discover fixtures, create match stories and manage your content from one workspace."}
          </p>


          <div className="nms-hero-label">
            <ShieldCheck size={15} />

            {arabic
              ? "مراجعة بشرية قبل النشر"
              : "Human approval before publishing"}
          </div>

        </div>


        <HeroPitch />

      </motion.section>


      {/* ======================================
          UNIFIED NAVIGATION
          ====================================== */}

      <motion.nav
        className="nms-tabs"
        aria-label={
          arabic
            ? "أقسام استوديو المباريات"
            : "Matchday Studio sections"
        }
        initial={
          reducedMotion
            ? false
            : { opacity: 0, y: 8 }
        }
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          delay: reducedMotion ? 0 : 0.15,
        }}
      >

        {tabs.map((tab) => {
          const Icon = tab.icon;

          const active = tab.id === activeTab;

          return (
            <Link
              key={tab.id}
              href={getTabHref(tab.id)}
              scroll={false}
              className="nms-tab"
              data-active={active}
              aria-current={
                active ? "page" : undefined
              }
            >
              {active && (
                <motion.span
                  layoutId="nms-active-tab"
                  className="nms-tab-indicator"
                  transition={{
                    duration: reducedMotion
                      ? 0
                      : 0.25,
                  }}
                />
              )}


              <span className="nms-tab-icon">
                <Icon size={20} />
              </span>


              <span className="nms-tab-copy">
                <strong>{tab.title}</strong>

                <small>{tab.description}</small>
              </span>


              <ChevronRight
                size={15}
                className="nms-tab-arrow"
              />

            </Link>
          );
        })}

      </motion.nav>


      {/* ======================================
          WORKSPACE CONTENT
          ====================================== */}

      <div className="nms-workspace">

        <div className="nms-workspace-toolbar">

          <div className="nms-breadcrumb">

            <span>
              {arabic
                ? "استوديو المباريات"
                : "Matchday Studio"}
            </span>

            <ChevronRight size={13} />

            <strong>
              {
                tabs.find(
                  (tab) => tab.id === activeTab
                )?.title
              }
            </strong>

          </div>


          <Link
            href="/approvals"
            className="nms-review-link"
          >
            {arabic
              ? "مركز المراجعة"
              : "Review Studio"}

            <ArrowUpRight size={14} />

          </Link>

        </div>


        {/* KEEP ALL ORIGINAL PANELS MOUNTED */}


        <section
          className="nms-panel nms-library-panel"
          hidden={activeTab !== "library"}
        >
          <LibraryPanel />
        </section>


        <section
          className="nms-panel nms-story-panel"
          hidden={activeTab !== "story"}
        >
          <StoryPanel />
        </section>


        <section
          className="nms-panel nms-matches-panel"
          hidden={activeTab !== "matches"}
        >
          <MatchesPanel />
        </section>

      </div>

    </main>
  );
}


/* ==========================================
   PAGE EXPORT
   ========================================== */

export default function MatchdayPage() {
  return (
    <Suspense
      fallback={
        <div className="nms-loading">
          <Activity size={22} />

          Loading Matchday Studio...
        </div>
      }
    >
      <MatchdayStudio />
    </Suspense>
  );
}
