"use client";

import {
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  motion,
  AnimatePresence,
  useReducedMotion,
} from "framer-motion";

import {
  Search,
  PenLine,
  ShieldCheck,
  ImageIcon,
  Check,
  X,
  Lock,
  Maximize,
  Minimize,
  Terminal,
  Activity,
  Clock,
  Play,
  RotateCcw,
  ArrowUpRight,
  AlertCircle,
} from "lucide-react";

import {
  mapAgentSteps,
  identifyAgent,
  getRecordedRewriteRounds,
  getApprovalState,
  type AgentId,
  type AgentStatus,
} from "@/lib/trace/tactical-mapper";

import type {
  ExecutionTraceStep,
} from "@/lib/trace/types";


interface TacticalNetworkProps {
  steps?: ExecutionTraceStep[];
  mode?: "live" | "fallback";
}

const EMPTY_STEPS: ExecutionTraceStep[] = [];


/* ==========================================
   AGENT CONFIGURATION
   ========================================== */

const AGENTS = [
  {
    id: "research" as const,
    number: "01",
    name: "Researcher",
    description: "Match Intelligence",
    icon: Search,
    x: 13,
    y: 48,
  },

  {
    id: "writer" as const,
    number: "02",
    name: "Social Writer",
    description: "EN / AR-EG",
    icon: PenLine,
    x: 37,
    y: 20,
  },

  {
    id: "editor" as const,
    number: "03",
    name: "Compliance Editor",
    description: "Sponsor RAG",
    icon: ShieldCheck,
    x: 63,
    y: 70,
  },

  {
    id: "designer" as const,
    number: "04",
    name: "Designer",
    description: "Visual Brief",
    icon: ImageIcon,
    x: 87,
    y: 43,
  },
];

const STATUS_COLORS: Record<
  AgentStatus,
  string
> = {
  unknown: "#A8BEC5",
  pending: "#A8BEC5",
  running: "#54C6DA",
  done: "#65DDA1",
  blocked: "#EF7777",
  failed: "#EF7777",
};

const STATUS_LABELS: Record<
  AgentStatus,
  string
> = {
  unknown: "Not reported",
  pending: "Waiting",
  running: "Processing",
  done: "Completed",
  blocked: "Blocked",
  failed: "Failed",
};


/* ==========================================
   TACTICAL NETWORK
   ========================================== */

export function TacticalNetwork({
  steps = EMPTY_STEPS,
  mode = "fallback",
}: TacticalNetworkProps) {

  const reducedMotion =
    useReducedMotion();

  const markerId =
    useId().replace(/:/g, "");

  const [selectedAgent, setSelectedAgent] =
    useState<AgentId | null>(null);

  const [expanded, setExpanded] =
    useState(false);

  const [replayVersion, setReplayVersion] =
    useState(0);

  const [replay, setReplay] =
    useState<{
      signature: string;
      version: number;
      cursor: number;
    }>({
      signature: "",
      version: -1,
      cursor: 0,
    });


  /* ========================================
     RECORDED AGENT EVENTS
     ======================================== */

  const agentEvents = useMemo(
    () =>
      steps.filter(
        (step) =>
          identifyAgent(step) !== null
      ),
    [steps]
  );

  const actualAgentSteps = useMemo(
    () => mapAgentSteps(steps),
    [steps]
  );

  const signature =
    JSON.stringify(steps);

  const canReplay =
    mode === "fallback" &&
    agentEvents.length > 0 &&
    !steps.some(
      (step) => step.status === "running"
    );

  const replayMatches =
    replay.signature === signature &&
    replay.version === replayVersion;

  const replayCursor = replayMatches
    ? replay.cursor
    : 0;

  const replaying =
    canReplay &&
    !reducedMotion &&
    replayCursor < agentEvents.length;

  const replayEvent = replaying
    ? agentEvents[replayCursor]
    : undefined;

  const replayAgent = replayEvent
    ? identifyAgent(replayEvent)
    : null;


  /* ========================================
     RECORDED DEMO PLAYBACK

     Animation only. Does not execute agents
     or modify the original trace statuses.
     ======================================== */

  useEffect(() => {
    if (
      !canReplay ||
      reducedMotion ||
      replayCursor >= agentEvents.length
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      setReplay({
        signature,

        version: replayVersion,

        cursor: replayCursor + 1,
      });
    }, 1300);

    return () => {
      window.clearTimeout(timer);
    };

  }, [
    canReplay,
    reducedMotion,
    replayCursor,
    agentEvents.length,
    signature,
    replayVersion,
  ]);


  const visibleAgentSteps =
    replaying
      ? mapAgentSteps(
          agentEvents.slice(
            0,
            replayCursor
          )
        )
      : actualAgentSteps;


  const completedCount = AGENTS.filter(
    (agent) =>
      visibleAgentSteps[agent.id]
        ?.status === "done"
  ).length;

  const reportedCount = AGENTS.filter(
    (agent) =>
      actualAgentSteps[agent.id] !==
      undefined
  ).length;

  const rewriteRounds =
    getRecordedRewriteRounds(steps);

  const approvalState =
    getApprovalState(steps);

  const runningStep = [...steps]
    .reverse()
    .find(
      (step) => step.status === "running"
    );

  const failedStep = [...steps]
    .reverse()
    .find(
      (step) =>
        step.status === "failed" ||
        step.status === "blocked"
    );

  const selectedStep = selectedAgent
    ? actualAgentSteps[selectedAgent]
    : undefined;

  const selectedConfig = AGENTS.find(
    (agent) => agent.id === selectedAgent
  );

  const approvalStep = [...steps]
    .reverse()
    .find(
      (step) =>
        step.id === "queue-for-approval"
    );

  const packageId =
    approvalStep?.evidence?.package_id;


  /* ========================================
     CONSOLE DATA
     ======================================== */

  const consoleSteps = replaying
    ? agentEvents.slice(
        0,
        replayCursor + 1
      )
    : steps;

  const activeMessage = replayEvent
    ? `Replay: ${replayEvent.title}`
    : runningStep
      ? runningStep.title
      : failedStep
        ? failedStep.title
        : steps.length > 0
          ? steps[steps.length - 1].title
          : "Awaiting verified match payload...";


  /* ========================================
     EXPANDED MODE
     ======================================== */

  useEffect(() => {
    if (!expanded) return;

    function handleEscape(
      event: KeyboardEvent
    ) {
      if (event.key === "Escape") {
        setExpanded(false);
      }
    }

    window.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleEscape
      );
    };

  }, [expanded]);


  /* ========================================
     RENDER
     ======================================== */

  return (
    <section
      className={[
        "tactical-network",
        expanded ? "tactical-expanded" : "",
      ].join(" ")}
    >

      {/* HEADER */}

      <header className="tactical-header">

        <div>

          <div className="tactical-eyebrow">
            <Activity size={13} />

            NEXUS INTELLIGENCE ENGINE
          </div>

          <h2>
            AI Tactical Network
          </h2>

          <p>
            Matchday workflow orchestration
          </p>

        </div>

        <div className="tactical-header-actions">

          <span className="tactical-mode">

            <span className="tactical-mode-dot" />

            {mode === "live"
              ? "LIVE TRACE"
              : replaying
                ? "DEMO REPLAY"
                : "DEMO RECORD"}

          </span>

          {canReplay && !reducedMotion && (

            <button
              type="button"
              className="tactical-icon-button"
              disabled={replaying}
              title="Replay recorded execution"
              aria-label="Replay recorded execution"
              onClick={() =>
                setReplayVersion(
                  (previous) => previous + 1
                )
              }
            >

              <RotateCcw size={15} />

            </button>

          )}

          <button
            type="button"
            className="tactical-icon-button"
            aria-label={
              expanded
                ? "Minimize tactical network"
                : "Expand tactical network"
            }
            aria-expanded={expanded}
            onClick={() =>
              setExpanded((previous) => !previous)
            }
          >

            {expanded ? (
              <Minimize size={17} />
            ) : (
              <Maximize size={17} />
            )}

          </button>

        </div>

      </header>


      {/* MODE INFORMATION */}

      {mode === "fallback" &&
        agentEvents.length > 0 && (

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-[#28525A] bg-[#061F23] px-3 py-2 text-[11px] text-[#A8BEC5]">

          <Play size={12} className="text-[#54C6DA]" />

          Recorded demo outputs.
          Playback is a visualization,
          not live AI execution.

        </div>

      )}


      {/* PROGRESS */}

      <div className="tactical-progress">

        <div className="tactical-progress-label">

          <span>
            {replaying
              ? "Replay progress"
              : "Recorded stage completion"}
          </span>

          <strong>
            {completedCount} / 4
          </strong>

        </div>

        <div
          className="tactical-progress-track"
          role="progressbar"
          aria-label="Recorded stage completion"
          aria-valuemin={0}
          aria-valuemax={4}
          aria-valuenow={completedCount}
        >

          <motion.div
            className="tactical-progress-fill"
            initial={false}
            animate={{
              width: `${completedCount * 25}%`,
            }}
            transition={{
              duration: reducedMotion
                ? 0
                : 0.65,

              ease: "easeOut",
            }}
          />

        </div>

      </div>


      {/* DIGITAL FOOTBALL PITCH */}

      <div className="tactical-pitch">

        <div
          className="tactical-pitch-texture"
          aria-hidden="true"
        />

        <div
          className="tactical-pitch-glow"
          aria-hidden="true"
        />


        {/* PITCH MARKINGS */}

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

            <rect
              x="24"
              y="24"
              width="952"
              height="452"
              rx="5"
            />

            <path d="M500 24V476" />

            <circle
              cx="500"
              cy="250"
              r="78"
            />

            <circle
              cx="500"
              cy="250"
              r="3"
              fill="currentColor"
            />

            <path d="M24 135H165V365H24" />

            <path d="M976 135H835V365H976" />

            <path d="M24 190H75V310H24" />

            <path d="M976 190H925V310H976" />

            <path d="M165 200Q225 250 165 300" />

            <path d="M835 200Q775 250 835 300" />

          </g>

        </svg>


        {/* DATA CONNECTIONS */}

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


          {AGENTS.slice(0, -1).map(
            (agent, index) => {
              const next = AGENTS[index + 1];

              const fromStatus =
                visibleAgentSteps[agent.id]
                  ?.status;

              const toStatus =
                visibleAgentSteps[next.id]
                  ?.status;

              const active =
                fromStatus === "done" &&
                (
                  toStatus === "running" ||
                  replayAgent === next.id
                );

              const complete =
                fromStatus === "done" &&
                toStatus === "done";

              const path =
                `M${agent.x * 10} ${agent.y * 5}
                 L${next.x * 10} ${next.y * 5}`;

              return (
                <g key={agent.id}>

                  <path
                    d={path}
                    fill="none"
                    stroke={
                      active || complete
                        ? "#65DDA1"
                        : "#54C6DA"
                    }
                    strokeOpacity={
                      active || complete
                        ? 0.85
                        : 0.25
                    }
                    strokeWidth={
                      active ? 3 : 1.5
                    }
                    strokeDasharray={
                      complete
                        ? undefined
                        : "6 8"
                    }
                    className={
                      active
                        ? "tactical-active-path"
                        : ""
                    }
                  />

                  {active && !reducedMotion && (

                    <>

                      <circle
                        r="6"
                        fill="#C5F5D0"
                        className="tactical-data-particle"
                      >

                        <animateMotion
                          path={path}
                          dur="1.2s"
                          repeatCount="indefinite"
                        />

                      </circle>

                      <circle
                        r="3"
                        fill="#54C6DA"
                        className="tactical-data-particle"
                      >

                        <animateMotion
                          path={path}
                          dur="1.2s"
                          begin="0.3s"
                          repeatCount="indefinite"
                        />

                      </circle>

                    </>

                  )}

                </g>
              );
            }
          )}


          {/* RECORDED REWRITE PATH */}

          {rewriteRounds !== null &&
            rewriteRounds > 0 &&
            (!replaying ||
              replayAgent === "editor") && (

              <g>

                <path
                  d="M610 315 Q550 30 390 90"
                  fill="none"
                  stroke="#54C6DA"
                  strokeOpacity="0.65"
                  strokeWidth="2"
                  strokeDasharray="5 7"
                  markerEnd={`url(#${markerId})`}
                />

                <text
                  x="520"
                  y="120"
                  textAnchor="middle"
                  fill="#54C6DA"
                  fontSize="10"
                >

                  RECORDED REWRITE ×
                  {rewriteRounds}

                </text>

              </g>

            )}

        </svg>


        {/* AGENT NODES */}

        {AGENTS.map((agent) => {
          const Icon = agent.icon;

          const step =
            visibleAgentSteps[agent.id];

          const actualStep =
            actualAgentSteps[agent.id];

          const status: AgentStatus =
            step?.status ?? "unknown";

          const isReplayFocus =
            replayAgent === agent.id;

          const active =
            status === "running" ||
            isReplayFocus;

          const color = active
            ? "#54C6DA"
            : STATUS_COLORS[status];

          const label = isReplayFocus
            ? "Replaying record"
            : replaying &&
                actualStep &&
                !step
              ? "Recorded"
              : mode === "fallback" &&
                  status === "done"
                ? "Demo output ready"
                : STATUS_LABELS[status];

          const selected =
            selectedAgent === agent.id;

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

                  active
                    ? "tactical-agent-running"
                    : `tactical-agent-${status}`,

                  selected
                    ? "tactical-selected"
                    : "",
                ].join(" ")}
                style={{
                  "--agent-color": color,
                } as React.CSSProperties}
                animate={
                  reducedMotion
                    ? undefined
                    : {
                        scale: active
                          ? 1.08
                          : 1,
                      }
                }
                whileHover={
                  reducedMotion
                    ? undefined
                    : { scale: 1.12 }
                }
                whileTap={
                  reducedMotion
                    ? undefined
                    : { scale: 0.96 }
                }
                transition={{
                  duration: reducedMotion
                    ? 0
                    : 0.3,
                }}
                aria-label={`${agent.name}: ${label}`}
                aria-pressed={selected}
                onClick={() =>
                  setSelectedAgent(
                    selected
                      ? null
                      : agent.id
                  )
                }
              >

                <div className="tactical-agent-orb">

                  {active && (

                    <>

                      <span className="tactical-radar-ring" />

                      <span className="tactical-radar-ring tactical-radar-delay" />

                    </>

                  )}

                  <span className="tactical-orb-ring" />

                  <span className="tactical-agent-number">

                    {agent.number}

                  </span>

                  <Icon
                    className="tactical-agent-icon"
                    size={25}
                  />

                  {status === "done" &&
                    !isReplayFocus && (

                      <span className="tactical-status-icon">

                        <Check size={11} />

                      </span>

                    )}

                  {(status === "failed" ||
                    status === "blocked") && (

                    <span className="tactical-status-icon">

                      <X size={11} />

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

                  {label}

                </span>

              </motion.button>

            </div>
          );
        })}


        {/* PITCH LABELS */}

        <div className="tactical-pitch-caption">
          WF / MATCHDAY PIPELINE
        </div>

        <div className="tactical-pitch-count">

          {reportedCount} STAGES REPORTED

        </div>

      </div>


      {/* WORKFLOW METRICS */}

      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">

        {[
          {
            label: "Reported stages",
            value: `${reportedCount}/4`,
          },

          {
            label: "Completed records",
            value: `${completedCount}/4`,
          },

          {
            label: "Recorded rewrites",
            value: rewriteRounds ?? "—",
          },

          {
            label: "Execution mode",
            value:
              mode === "live"
                ? "Live"
                : "Demo",
          },
        ].map((metric) => (

          <div
            key={metric.label}
            className="rounded-xl border border-[#28525A] bg-[#061F23] p-3"
          >

            <p className="text-[10px] text-[#A8BEC5]">

              {metric.label}

            </p>

            <p className="mt-1 font-mono text-lg font-semibold text-[#C5F5D0]">

              {metric.value}

            </p>

          </div>

        ))}

      </div>


      {/* INTERACTIVE AGENT DETAILS */}

      <AnimatePresence>

        {selectedConfig && (

          <motion.div
            key={selectedConfig.id}
            className="tactical-agent-details"
            initial={
              reducedMotion
                ? false
                : { opacity: 0, y: 12 }
            }
            animate={{
              opacity: 1,
              y: 0,
            }}
            exit={
              reducedMotion
                ? undefined
                : { opacity: 0, y: -8 }
            }
          >

            <div className="tactical-details-header">

              <div>

                <h3>

                  {selectedConfig.name}

                </h3>

                <p>

                  {selectedConfig.description}

                </p>

              </div>

              <button
                type="button"
                className="tactical-icon-button"
                aria-label="Close agent details"
                onClick={() =>
                  setSelectedAgent(null)
                }
              >

                <X size={16} />

              </button>

            </div>


            {selectedStep ? (

              <>

                <div className="tactical-details-meta">

                  <span>

                    {STATUS_LABELS[
                      selectedStep.status
                    ]}

                  </span>

                  <span>

                    <Clock size={12} />

                    {selectedStep.durationMs > 0
                      ? `${selectedStep.durationMs} ms`
                      : "Not separately timed"}

                  </span>

                  <span>

                    {selectedStep.layer}

                  </span>

                </div>

                <p className="tactical-step-title">

                  {selectedStep.title}

                </p>

                {selectedStep.evidence && (

                  <pre className="tactical-evidence">

                    {JSON.stringify(
                      selectedStep.evidence,
                      null,
                      2
                    )}

                  </pre>

                )}

              </>

            ) : (

              <p className="tactical-empty-details">

                No execution record has been
                reported for this agent.

              </p>

            )}

          </motion.div>

        )}

      </AnimatePresence>


      {/* EXECUTION CONSOLE */}

      <div className="tactical-console">

        <div className="tactical-console-header">

          <Terminal size={14} />

          <span>

            {replaying
              ? "RECORDED EXECUTION REPLAY"
              : "EXECUTION CONSOLE"}

          </span>

          <div className="tactical-console-dots">

            <span />
            <span />
            <span />

          </div>

        </div>


        <div
          className="tactical-console-content"
          role="status"
        >

          {failedStep && !replaying && (

            <AlertCircle
              size={14}
              className="shrink-0 text-[#EF7777]"
            />

          )}

          <span className="tactical-console-prefix">

            &gt;

          </span>

          <span>

            {activeMessage}

          </span>

          {(replaying || runningStep) && (

            <span className="tactical-console-cursor">

              _

            </span>

          )}

        </div>


        <div className="max-h-40 space-y-1 overflow-auto border-t border-[#28525A] px-4 py-3 font-mono text-[11px]">

          {consoleSteps.slice(-8).map(
            (step, index) => (

              <div
                key={`${step.id}-${index}`}
                className="flex items-start gap-2 text-[#A8BEC5]"
              >

                <span className="shrink-0 text-[#54C6DA]">

                  {String(index + 1).padStart(
                    2,
                    "0"
                  )}

                </span>

                <span>

                  {step.title}

                  {" — "}

                  {STATUS_LABELS[step.status]}

                </span>

              </div>

            )
          )}

        </div>

      </div>


      {/* HUMAN APPROVAL GATE */}

      <footer className="tactical-footer">

        <div className="tactical-approval-gate">

          <div className="tactical-lock-icon">

            <Lock size={17} />

          </div>

          <div>

            <strong>
              Human Approval Gate
            </strong>

            <p>
              {approvalState}
            </p>

          </div>

        </div>

        {typeof packageId === "string" &&
          packageId.length > 0 &&
          !replaying ? (

            <Link
              href={`/approvals?package=${encodeURIComponent(packageId)}`}
              className="inline-flex items-center gap-2 rounded-lg border border-[#65DDA1]/30 bg-[#145C50]/30 px-3 py-2 text-xs text-[#C5F5D0] transition-colors hover:bg-[#145C50]/60"
            >

              Review Package

              <ArrowUpRight size={13} />

            </Link>

          ) : (

            <span className="tactical-policy-label">

              MANDATORY POLICY

            </span>

          )}

      </footer>

    </section>
  );
}