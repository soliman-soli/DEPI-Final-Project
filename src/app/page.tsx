"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type MouseEvent,
} from "react";

import Link from "next/link";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from "framer-motion";

import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  Check,
  ChevronDown,
  Database,
  Fingerprint,
  LockKeyhole,
  Network,
  PenTool,
  Play,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";

import { useI18n } from "@/lib/i18n/context";

import type { ContentPackageRecord, MatchRecord } from "@/lib/supabase/types";

import { Scoreboard } from "@/components/studio/scoreboard";

import LandingEnergy from "@/components/effects/landing-energy";

import "./landing.css";


const SAMPLE_PREVIEW_MATCH: MatchRecord = {
  id: "sample-preview-match",
  external_id: "af-sample-1",
  status: "processed",
  created_at: "2026-04-02T12:00:00Z",
  payload: {
    league: "Premier League",
    country: "England",
    season: 2024,
    round: "Regular Season - 31",
    date: "2024-04-04T19:15:00Z",
    venue: "Emirates Stadium",
    teams: {
      home: { name: "Arsenal", tag: "ARS", score: 2 },
      away: { name: "Chelsea", tag: "CHE", score: 1 },
    },
    score: { ft: { home: 2, away: 1 } },
    winner: "Arsenal",
    mvp: { player: "B. Saka", goals: 1, assists: 1 },
    sponsor: "HyperPulse",
    verified_source: "api-football",
  },
};

const SAMPLE_PREVIEW_PKG: ContentPackageRecord = {
  id: "sample-preview-pkg",
  match_id: "sample-preview-match",
  status: "in_review",
  rewrite_rounds: 0,
  created_at: "2026-04-02T12:05:00Z",
};

const WORKFLOWS = [
  {
    name: "Match Library & Story Planner",
    summary:
      "API-Football fixture import → Moment extraction → EN/AR-EG Writer → Compliance RAG → AI Moment Illustration (max 2 rewrites) → Portal Approvals.",
  },
  {
    name: "Portal Review & Moment Revise",
    summary:
      "Approve with 10s Undo, Request Changes (triggers n8n moment-revise), or Hold-to-Reject directly inside the studio with named reviewer attribution.",
  },
  {
    name: "Scheduled Publisher & Guardrails",
    summary:
      "5-minute publisher for human-approved scheduled moments, Monday Sponsor Deliverables Proof PDF compiler, and Guardrails probe endpoint.",
  },
  {
    name: "Portal Media Desk Agent",
    summary:
      "Thread-based assistant reading imported match dossiers, sponsor rules, and playbook chunks with inline moment approval actions.",
  },
  {
    name: "Playbook Ingestion",
    summary:
      "PDF upload → text extraction → chunking → embedding → storage in pgvector for Compliance Editor retrieval.",
  },
];


const INTRO_KEY = "nexus-landing-intro-v1";


/* ========================================
   NEXUS BRAND
   ======================================== */

function NexusLogo({
  size = 70,
}: {
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <path
        d="M14 81V19H30L76 65V19H91V81H75L29 35V81Z"
        fill="currentColor"
      />
    </svg>
  );
}


/* ========================================
   CINEMATIC INTRO
   ======================================== */

function CinematicIntro() {
  const reducedMotion = useReducedMotion();

  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (reducedMotion !== false) return;

    let dismissed = false;

    try {
      dismissed =
        sessionStorage.getItem(INTRO_KEY) === "1";
    } catch {
      // Continue if storage is unavailable.
    }

    if (dismissed) return;

    const start = window.requestAnimationFrame(() => {
      setOpen(true);
    });

    const finish = window.setTimeout(() => {
      setOpen(false);

      try {
        sessionStorage.setItem(INTRO_KEY, "1");
      } catch {
        // Storage is optional.
      }
    }, 2800);

    return () => {
      window.cancelAnimationFrame(start);
      window.clearTimeout(finish);
    };
  }, [reducedMotion]);

  function closeIntro() {
    setOpen(false);

    try {
      sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      // Storage is optional.
    }
  }

  useEffect(() => {
    if (!open) return;

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);

        try {
          sessionStorage.setItem(INTRO_KEY, "1");
        } catch {
          // Storage is optional.
        }
      }
    }

    window.addEventListener("keydown", handleKey);

    return () =>
      window.removeEventListener(
        "keydown",
        handleKey
      );
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="nxl-intro"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            scale: 1.04,
          }}
          transition={{
            duration: 0.65,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <div
            className="nxl-intro-grid"
            aria-hidden="true"
          />

          <motion.div
            className="nxl-intro-content"
            initial={{
              opacity: 0,
              scale: 0.9,
              filter: "blur(12px)",
            }}
            animate={{
              opacity: 1,
              scale: 1,
              filter: "blur(0px)",
            }}
            transition={{ duration: 0.8 }}
          >
            <div className="nxl-intro-radar">

              <span />
              <span />
              <span />

              <div className="nxl-intro-logo">
                <NexusLogo size={88} />
              </div>

            </div>

            <h2>NEXUS</h2>

            <p>STUDIO</p>

            <small>
              MATCHDAY INTELLIGENCE
            </small>

            <div className="nxl-intro-progress">

              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{
                  duration: 2.5,
                  ease: "linear",
                }}
              />

            </div>

            <span className="nxl-intro-caption">
              INITIALIZING EXPERIENCE
            </span>

          </motion.div>

          <button
            type="button"
            onClick={closeIntro}
            className="nxl-intro-skip"
          >
            Skip intro
            <ArrowRight size={15} />
          </button>

        </motion.div>
      )}
    </AnimatePresence>
  );
}


/* ========================================
   SCROLL REVEAL
   ======================================== */

function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={
        reducedMotion
          ? false
          : { opacity: 0, y: 30 }
      }
      whileInView={{
        opacity: 1,
        y: 0,
      }}
      viewport={{
        once: true,
        amount: 0.12,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.7,
        delay: reducedMotion ? 0 : delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}


/* ========================================
   INTERACTIVE CARD
   ======================================== */

function TiltCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();

  function handleMove(
    event: MouseEvent<HTMLDivElement>
  ) {
    if (reducedMotion) return;

    const el = event.currentTarget;

    const rect = el.getBoundingClientRect();

    const x =
      (event.clientX - rect.left) / rect.width;

    const y =
      (event.clientY - rect.top) / rect.height;

    el.style.setProperty(
      "--rx",
      `${(0.5 - y) * 8}deg`
    );

    el.style.setProperty(
      "--ry",
      `${(x - 0.5) * 8}deg`
    );

    el.style.setProperty(
      "--spot-x",
      `${x * 100}%`
    );

    el.style.setProperty(
      "--spot-y",
      `${y * 100}%`
    );
  }

  function reset(
    event: MouseEvent<HTMLDivElement>
  ) {
    event.currentTarget.style.setProperty(
      "--rx",
      "0deg"
    );

    event.currentTarget.style.setProperty(
      "--ry",
      "0deg"
    );
  }

  return (
    <div
      className={`nxl-tilt ${className}`}
      onMouseMove={handleMove}
      onMouseLeave={reset}
    >
      {children}
    </div>
  );
}


/* ========================================
   MAGNETIC LINK
   ======================================== */

function MagneticLink({
  href,
  children,
  secondary = false,
}: {
  href: string;
  children: ReactNode;
  secondary?: boolean;
}) {
  const reducedMotion = useReducedMotion();

  const ref = useRef<HTMLAnchorElement>(null);

  function move(
    event: MouseEvent<HTMLAnchorElement>
  ) {
    if (reducedMotion || !ref.current) return;

    const rect =
      event.currentTarget.getBoundingClientRect();

    const x =
      event.clientX - rect.left - rect.width / 2;

    const y =
      event.clientY - rect.top - rect.height / 2;

    ref.current.style.translate =
      `${x * 0.08}px ${y * 0.14}px`;
  }

  return (
    <Link
      ref={ref}
      href={href}
      onMouseMove={move}
      onMouseLeave={() => {
        if (ref.current) {
          ref.current.style.translate = "0px 0px";
        }
      }}
      className={`nxl-button ${
        secondary
          ? "nxl-button-secondary"
          : "nxl-button-primary"
      }`}
    >
      {children}
    </Link>
  );
}


/* ========================================
   MAIN LANDING PAGE
   ======================================== */

export default function LandingPage() {
  const { t, lang } = useI18n();

  const arabic = lang === "ar";

  const reducedMotion = useReducedMotion();

  const tr = (en: string, ar: string) =>
    arabic ? ar : en;

  const [activeWorkflow, setActiveWorkflow] =
    useState<number | null>(0);

  const [activeAgent, setActiveAgent] =
    useState(0);

  const { scrollYProgress } = useScroll();

  const progress = useSpring(
    scrollYProgress,
    {
      stiffness: 100,
      damping: 30,
      restDelta: 0.001,
    }
  );

  const previewMatch = SAMPLE_PREVIEW_MATCH;
  const previewPkg = SAMPLE_PREVIEW_PKG;

  const agents = [
    {
      num: "01",
      icon: BrainCircuit,
      color: "#38D9F5",
      title: t.landing.agents.researcher.name,
      desc: t.landing.agents.researcher.desc,
    },
    {
      num: "02",
      icon: PenTool,
      color: "#A5E7FF",
      title: t.landing.agents.writer.name,
      desc: t.landing.agents.writer.desc,
    },
    {
      num: "03",
      icon: ShieldCheck,
      color: "#37E6B0",
      title: t.landing.agents.compliance.name,
      desc: t.landing.agents.compliance.desc,
    },
    {
      num: "04",
      icon: Fingerprint,
      color: "#76F5CF",
      title: t.landing.agents.designer.name,
      desc: t.landing.agents.designer.desc,
    },
  ];

  const guardrails = [
    {
      title: t.landing.guardrails.g1Title,
      desc: t.landing.guardrails.g1Desc,
      icon: LockKeyhole,
    },
    {
      title: t.landing.guardrails.g2Title,
      desc: t.landing.guardrails.g2Desc,
      icon: Database,
    },
    {
      title: t.landing.guardrails.g3Title,
      desc: t.landing.guardrails.g3Desc,
      icon: ShieldCheck,
    },
  ];

  function heroSpotlight(
    event: MouseEvent<HTMLElement>
  ) {
    if (reducedMotion) return;

    const rect =
      event.currentTarget.getBoundingClientRect();

    event.currentTarget.style.setProperty(
      "--hero-x",
      `${event.clientX - rect.left}px`
    );

    event.currentTarget.style.setProperty(
      "--hero-y",
      `${event.clientY - rect.top}px`
    );
  }

  return (
    <div className="nxl-landing">

      <CinematicIntro />

      <motion.div
        className="nxl-scroll-progress"
        style={{
          scaleX: reducedMotion
            ? scrollYProgress
            : progress,
        }}
      />


      {/* ==================================
          CINEMATIC HERO
          ================================== */}

      <section
        className="nxl-hero"
        onMouseMove={heroSpotlight}
      >

        <div className="nxl-hero-image" />

        <div className="nxl-hero-overlay" />

        <div className="nxl-hero-spotlight" />

        <LandingEnergy />

        <div
          className="nxl-particles"
          aria-hidden="true"
        >
          {Array.from(
            { length: 22 },
            (_, index) => (
              <i
                key={index}
                style={{
                  left: `${(index * 37) % 100}%`,
                  top: `${(index * 23) % 100}%`,
                  animationDelay:
                    `${(index % 8) * 0.7}s`,
                  animationDuration:
                    `${5 + (index % 6)}s`,
                }}
              />
            )
          )}
        </div>

        <div className="nxl-hero-inner">

          <motion.div
            initial={
              reducedMotion
                ? false
                : { opacity: 0, y: 15 }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{ duration: 0.8 }}
            className="nxl-kicker"
          >
            <Sparkles size={15} />

            {tr(
              "THE NEXT GENERATION OF MATCHDAY",
              "الجيل الجديد من محتوى المباريات"
            )}
          </motion.div>


          <motion.h1
            initial={
              reducedMotion
                ? false
                : {
                    opacity: 0,
                    y: 35,
                    filter: "blur(9px)",
                  }
            }
            animate={{
              opacity: 1,
              y: 0,
              filter: "blur(0px)",
            }}
            transition={{
              duration: 0.9,
              delay: reducedMotion ? 0 : 0.15,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {arabic ? (
              <>
                من قلب المباراة
                <br />
                <span>إلى محتوى استثنائي.</span>
              </>
            ) : (
              <>
                From Matchday
                <br />
                to <span>Masterpiece.</span>
              </>
            )}
          </motion.h1>


          <motion.p
            initial={
              reducedMotion
                ? false
                : { opacity: 0, y: 15 }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.8,
              delay: reducedMotion ? 0 : 0.3,
            }}
            className="nxl-hero-description"
          >
            {t.landing.heroSubtitle}
          </motion.p>


          <motion.div
            initial={
              reducedMotion
                ? false
                : { opacity: 0, y: 15 }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            transition={{
              duration: 0.7,
              delay: reducedMotion ? 0 : 0.5,
            }}
            className="nxl-hero-actions"
          >

            <MagneticLink href="/dashboard">

              {t.common.openDashboard}

              <ArrowUpRight size={19} />

            </MagneticLink>

            <MagneticLink
              href="/matchday?tab=story"
              secondary
            >

              <Play size={16} />

              {t.common.runDemoMatch}

            </MagneticLink>

          </motion.div>


          <div className="nxl-hero-trust">

            <span>
              <ShieldCheck size={15} />
              Sponsor Compliance
            </span>

            <span>
              <LockKeyhole size={15} />
              Human Approval
            </span>

          </div>

        </div>

        <a
          href="#nxl-overview"
          className="nxl-scroll-cue"
          aria-label="Explore the landing page"
        >
          <span>SCROLL TO EXPLORE</span>
          <ArrowDown size={20} />
        </a>

        <div className="nxl-hero-index">
          NEXUS STUDIO / 01
        </div>

      </section>


      {/* ==================================
          PLATFORM STATISTICS
          ================================== */}

      <section
        id="nxl-overview"
        className="nxl-container nxl-stats"
      >

        {[
          {
            value: "04",
            label: tr(
              "Specialized AI Agents",
              "وكلاء ذكاء اصطناعي"
            ),
          },
          {
            value: "05",
            label: tr(
              "Documented Workflows",
              "مسارات عمل موثقة"
            ),
          },
          {
            value: "02",
            label: tr(
              "Content Languages",
              "لغات المحتوى"
            ),
          },
          {
            value: "03",
            label: tr(
              "Social Platforms",
              "منصات التواصل"
            ),
          },
        ].map((stat, index) => (

          <Reveal
            key={stat.label}
            delay={index * 0.08}
          >
            <div className="nxl-stat">

              <strong>{stat.value}</strong>

              <span>{stat.label}</span>

            </div>
          </Reveal>

        ))}

      </section>


      {/* ==================================
          AI PIPELINE
          ================================== */}

      <section
        id="pipeline"
        className="nxl-container nxl-section"
      >

        <Reveal>

          <div className="nxl-section-heading">

            <span className="nxl-kicker">
              <Network size={15} />
              MULTI-AGENT INTELLIGENCE
            </span>

            <h2>
              Four Agents.
              <br />
              <span>One Connected Studio.</span>
            </h2>

            <p>{t.landing.howItWorksSub}</p>

          </div>

        </Reveal>


        <div className="nxl-agent-network">

          <div
            className="nxl-network-track"
            aria-hidden="true"
          />

          {agents.map((agent, index) => {

            const Icon = agent.icon;

            return (
              <Reveal
                key={agent.num}
                delay={index * 0.1}
              >

                <TiltCard
                  className={
                    activeAgent === index
                      ? "nxl-agent-card active"
                      : "nxl-agent-card"
                  }
                >

                  <button
                    type="button"
                    aria-pressed={
                      activeAgent === index
                    }
                    onClick={() =>
                      setActiveAgent(index)
                    }
                    className="nxl-agent-trigger"
                  >

                    <div className="nxl-agent-top">

                      <span>
                        AGENT / {agent.num}
                      </span>

                      <span className="nxl-agent-dot" />

                    </div>

                    <div
                      className="nxl-agent-icon"
                      style={{
                        color: agent.color,
                      }}
                    >
                      <Icon size={34} />
                    </div>

                    <h3>{agent.title}</h3>

                    <p>{agent.desc}</p>

                    <span className="nxl-agent-inspect">
                      Inspect agent

                      <ArrowUpRight size={14} />
                    </span>

                  </button>

                </TiltCard>

              </Reveal>
            );
          })}

        </div>


        <AnimatePresence mode="wait">

          <motion.div
            key={activeAgent}
            initial={
              reducedMotion
                ? false
                : { opacity: 0, y: 8 }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={{
              opacity: 0,
            }}
            transition={{
              duration: reducedMotion ? 0 : 0.3,
            }}
            className="nxl-agent-inspector"
          >

            <div>
              <span>
                AGENT {agents[activeAgent].num}
              </span>

              <h3>
                {agents[activeAgent].title}
              </h3>

              <p>
                {agents[activeAgent].desc}
              </p>
            </div>

            <Link href="/architecture">
              Explore Architecture
              <ArrowRight size={16} />
            </Link>

          </motion.div>

        </AnimatePresence>

        <div className="nxl-approval-gate">

          <LockKeyhole size={20} />

          <div>

            <strong>
              {tr(
                "Human Approval Gate",
                "بوابة الموافقة البشرية"
              )}
            </strong>

            <p>
              {tr(
                "No automatic publishing without recorded human approval.",
                "لا نشر تلقائي بدون موافقة بشرية مسجلة."
              )}
            </p>

          </div>

        </div>

      </section>


      {/* ==================================
          PRODUCT PREVIEW
          ================================== */}

      <section className="nxl-container nxl-section">

        <Reveal>

          <div className="nxl-section-heading">

            <span className="nxl-kicker">
              <Sparkles size={15} />
              INSIDE THE EXPERIENCE
            </span>

            <h2>
              Your Matchday.
              <br />
              <span>Your Command Center.</span>
            </h2>

            <p>
              Explore a sample match and its
              approval workspace.
            </p>

          </div>

        </Reveal>


        <Reveal className="nxl-product-window">

          <div className="nxl-window-bar">

            <div className="nxl-window-dots">
              <i />
              <i />
              <i />
            </div>

            <span dir="ltr">
              nexus / approval workspace
            </span>

            <small>
              {lang === "ar" ? "عينة معاينة تجريبية" : "SAMPLE PREVIEW DATA"}
            </small>

          </div>

          <div className="nxl-preview-grid">

            <Scoreboard
              match={previewMatch}
              pkg={previewPkg}
            />

            <div className="nxl-preview-checklist">

              <div className="nxl-preview-header">

                <ShieldCheck size={25} />

                <h3>
                  {t.landing.preview.checklistTitle}
                </h3>

              </div>

              {[
                t.landing.preview.rule1,
                t.landing.preview.rule2,
                t.landing.preview.rule3,
              ].map((rule) => (

                <div
                  className="nxl-preview-rule"
                  key={rule}
                >
                  <Check size={16} />
                  <span>{rule}</span>
                </div>

              ))}

              <p className="nxl-preview-note">
                Illustrative sample review.
                Decisions are made in the
                actual approvals workspace.
              </p>

              <MagneticLink href="/approvals">

                Open Review Studio

                <ArrowUpRight size={16} />

              </MagneticLink>

            </div>

          </div>

        </Reveal>

      </section>


      {/* ==================================
          GUARDRAILS
          ================================== */}

      <section
        id="guardrails"
        className="nxl-container nxl-section"
      >

        <Reveal>

          <div className="nxl-section-heading">

            <span className="nxl-kicker">
              <ShieldCheck size={15} />
              TRUST BY DESIGN
            </span>

            <h2>
              Built for Speed.
              <br />
              <span>Designed for Trust.</span>
            </h2>

            <p>{t.landing.guardrailsSub}</p>

          </div>

        </Reveal>


        <div className="nxl-security-grid">

          {guardrails.map((guardrail, index) => {

            const Icon = guardrail.icon;

            return (
              <Reveal
                key={guardrail.title}
                delay={index * 0.12}
              >

                <TiltCard className="nxl-security-card">

                  <div className="nxl-security-radar">

                    <i />
                    <i />
                    <i />

                    <Icon size={34} />

                  </div>

                  <span className="nxl-security-index">
                    GUARDRAIL / 0{index + 1}
                  </span>

                  <h3>{guardrail.title}</h3>

                  <p>{guardrail.desc}</p>

                  <Link href="/playbook">

                    Explore Guardrails

                    <ArrowUpRight size={14} />

                  </Link>

                </TiltCard>

              </Reveal>
            );
          })}

        </div>

      </section>


      {/* ==================================
          AUTOMATION WORKFLOWS
          ================================== */}

      <section className="nxl-container nxl-section">

        <Reveal>

          <div className="nxl-section-heading">

            <span className="nxl-kicker">
              <Workflow size={15} />
              CONNECTED AUTOMATION
            </span>

            <h2>
              Beyond Content.
              <br />
              <span>A Complete Ecosystem.</span>
            </h2>

            <p>{t.landing.automationSub}</p>

          </div>

        </Reveal>


        <div className="nxl-workflows">

          {WORKFLOWS.map((workflow, index) => {

            const expanded =
              activeWorkflow === index;

            return (
              <Reveal
                key={workflow.name}
                delay={index * 0.06}
              >

                <div
                  className={`nxl-workflow ${
                    expanded ? "expanded" : ""
                  }`}
                >

                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`nxl-workflow-${index}`}
                    onClick={() =>
                      setActiveWorkflow(
                        expanded ? null : index
                      )
                    }
                  >

                    <span className="nxl-workflow-number">
                      0{index + 1}
                    </span>

                    <strong>
                      {workflow.name}
                    </strong>

                    <ChevronDown size={19} />

                  </button>

                  <AnimatePresence>

                    {expanded && (

                      <motion.div
                        id={`nxl-workflow-${index}`}
                        initial={{
                          height: 0,
                          opacity: 0,
                        }}
                        animate={{
                          height: "auto",
                          opacity: 1,
                        }}
                        exit={{
                          height: 0,
                          opacity: 0,
                        }}
                        transition={{
                          duration:
                            reducedMotion ? 0 : 0.35,
                        }}
                        className="nxl-workflow-body"
                      >

                        <p>{workflow.summary}</p>

                      </motion.div>

                    )}

                  </AnimatePresence>

                </div>

              </Reveal>
            );
          })}

        </div>

      </section>


      {/* ==================================
          FINAL CINEMATIC CTA
          ================================== */}

      <Reveal className="nxl-container">

        <section className="nxl-final-cta">

          <div
            className="nxl-final-rings"
            aria-hidden="true"
          >
            <i />
            <i />
            <i />
          </div>

          <div className="nxl-final-content">

            <div className="nxl-final-logo">
              <NexusLogo size={54} />
            </div>

            <span className="nxl-kicker">
              YOUR NEXT MATCH STARTS HERE
            </span>

            <h2>
              Ready for
              <br />
              <span>the Next Match?</span>
            </h2>

            <p>
              Research. Create. Review. Deliver.
              <br />
              All in one connected workspace.
            </p>

            <div className="nxl-hero-actions">

              <MagneticLink href="/dashboard">
                {t.common.openDashboard}
                <ArrowUpRight size={19} />
              </MagneticLink>

              <MagneticLink
                href="/matchday?tab=library"
                secondary
              >
                <Play size={16} />
                {t.nav.library}
              </MagneticLink>

            </div>

          </div>

        </section>

      </Reveal>


      {/* ==================================
          FOOTER
          ================================== */}

      <footer className="nxl-container nxl-footer">

        <div className="nxl-footer-brand">

          <NexusLogo size={28} />

          <div>
            <strong>NEXUS STUDIO</strong>
            <small>Matchday Intelligence</small>
          </div>

        </div>

        <nav aria-label="Footer navigation">

          <Link href="/dashboard">
            {t.nav.dashboard}
          </Link>

          <Link href="/approvals">
            {t.nav.approvals}
          </Link>

          <Link href="/playbook">
            {t.nav.guardrails}
          </Link>

          <Link href="/architecture">
            {t.nav.architecture}
          </Link>

        </nav>

        <p>{t.landing.footerNote}</p>

      </footer>

    </div>
  );
}
