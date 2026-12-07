"use client";

import { useId, useState } from "react";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";

import {
  Activity,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CalendarClock,
  Database,
  FileBarChart2,
  Fingerprint,
  GitBranch,
  Layers,
  LockKeyhole,
  MessagesSquare,
  Monitor,
  Network,
  ShieldCheck,
  UserCheck,
  Workflow,
  Zap,
} from "lucide-react";

import { useI18n } from "@/lib/i18n/context";
import "./architecture.css";


/* ========================================
   SYSTEM NODES
   ======================================== */

const NODES = [
  {
    id: "portal",
    name: "Portal",
    subtitle: "Next.js Workspace",
    icon: Monitor,
    x: 14,
    y: 16,
    color: "#38D9F5",
    description: "Match intake, review interface and reporting.",
  },
  {
    id: "n8n",
    name: "n8n",
    subtitle: "Orchestration",
    icon: Workflow,
    x: 39,
    y: 16,
    color: "#A5E7FF",
    description: "Workflow orchestration and webhook processing.",
  },
  {
    id: "agents",
    name: "AI Agents",
    subtitle: "Content Pipeline",
    icon: BrainCircuit,
    x: 64,
    y: 16,
    color: "#38D9F5",
    description: "Researcher, Writer, Compliance Editor and Designer.",
  },
  {
    id: "validator",
    name: "Validator",
    subtitle: "Safety & Compliance",
    icon: ShieldCheck,
    x: 86,
    y: 39,
    color: "#37E6B0",
    description: "Character limits, sponsor rules, grounding and rewrite limits.",
  },
  {
    id: "database",
    name: "Supabase",
    subtitle: "PostgreSQL",
    icon: Database,
    x: 39,
    y: 45,
    color: "#37E6B0",
    description: "Persistent records, approval decisions and audit data.",
  },
  {
    id: "slack",
    name: "Slack",
    subtitle: "Media Desk",
    icon: MessagesSquare,
    x: 14,
    y: 45,
    color: "#A5E7FF",
    description: "Manager requests and interactive review actions.",
  },
  {
    id: "human",
    name: "Human Review",
    subtitle: "Approval Gate",
    icon: UserCheck,
    x: 14,
    y: 79,
    color: "#EAC574",
    description: "Named human approval before publishing.",
  },
  {
    id: "scheduler",
    name: "Scheduler",
    subtitle: "Scheduled Jobs",
    icon: CalendarClock,
    x: 64,
    y: 79,
    color: "#38D9F5",
    description: "Hourly publishing and weekly report jobs.",
  },
  {
    id: "reports",
    name: "Reports",
    subtitle: "Sponsor Proof",
    icon: FileBarChart2,
    x: 86,
    y: 79,
    color: "#A5E7FF",
    description: "Weekly sponsor deliverables proof.",
  },
  {
    id: "rag",
    name: "pgvector",
    subtitle: "Knowledge Base",
    icon: BookOpen,
    x: 64,
    y: 45,
    color: "#37E6B0",
    description: "Indexed playbook chunks and sponsor rule retrieval.",
  },
  {
    id: "publisher",
    name: "Publisher",
    subtitle: "Approval Required",
    icon: LockKeyhole,
    x: 39,
    y: 79,
    color: "#37E6B0",
    description: "Publishes packages only after authorized human approval.",
  },
] as const;


type NodeId = (typeof NODES)[number]["id"];

type Edge = readonly [NodeId, NodeId];

interface WorkflowSpec {
  id: string;
  index: string;
  name: string;
  arabicName: string;
  column: string;
  triggers: string;
  steps: string;
  stages: string[];
  tables: string[];
  edges: Edge[];
}


/* ========================================
   WORKFLOW SPECIFICATIONS
   ======================================== */

const WORKFLOWS: WorkflowSpec[] = [
  {
    id: "studio-pipeline",
    index: "01",
    name: "Studio Pipeline",
    arabicName: "خط إنتاج المحتوى",
    column: "n8n",

    triggers:
      "Match-end webhook, Content Calendar sheet (every 5 min), revise webhook",

    steps:
      "Match upsert → sponsor rules and playbook retrieval → Researcher → Writer (EN + Egyptian Arabic) → Compliance Editor → Validator (character limits, banned words, number grounding; max 2 rewrite rounds then human escalation) → Designer Brief with IP/AI disclosure gate → save → send to Slack for approval.",

    stages: [
      "Match intake",
      "Sponsor rules & RAG",
      "Researcher",
      "Bilingual Writer",
      "Compliance Editor",
      "Validator · Max 2 rewrites",
      "Designer Brief",
      "Save package",
      "Human review",
    ],

    tables: [
      "matches",
      "content_packages",
      "post_variants",
      "compliance_checks",
      "grounded_claims",
      "design_briefs",
      "audit_log",
    ],

    edges: [
      ["portal", "n8n"],
      ["n8n", "database"],
      ["database", "rag"],
      ["rag", "agents"],
      ["n8n", "agents"],
      ["agents", "validator"],
      ["validator", "database"],
      ["database", "slack"],
      ["slack", "human"],
    ],
  },

  {
    id: "slack-interactions",
    index: "02",
    name: "Slack Interactions",
    arabicName: "تفاعلات سلاك",
    column: "Slack",

    triggers:
      "Approve / Request Changes / Reject buttons",

    steps:
      "Records the reviewer's real name and decision timestamp. Request Changes re-runs the Studio Pipeline with the reviewer's feedback.",

    stages: [
      "Reviewer decision",
      "Slack interaction",
      "Record approval",
      "Update package",
      "Re-run pipeline if changes requested",
    ],

    tables: [
      "approvals",
      "content_packages",
      "audit_log",
    ],

    edges: [
      ["human", "slack"],
      ["slack", "n8n"],
      ["n8n", "database"],
      ["n8n", "agents"],
    ],
  },

  {
    id: "scheduled-jobs",
    index: "03",
    name: "Scheduled Jobs & Guardrails",
    arabicName: "المهام المجدولة والضوابط",
    column: "Supabase",

    triggers:
      "Hourly publisher, Mondays 08:00 proof job, Guardrails test webhook",

    steps:
      "Hourly publisher publishes only packages with a named human approval. Weekly job compiles the Sponsor Deliverables Proof PDF every Monday at 08:00. Guardrail test webhook validates enforcement on demand.",

    stages: [
      "Scheduled trigger or test webhook",
      "Read package and approval records",
      "Enforce publishing guardrail",
      "Publish eligible content",
      "Compile weekly sponsor proof",
    ],

    tables: [
      "publish_log",
      "sponsor_reports",
    ],

    edges: [
      ["scheduler", "database"],
      ["database", "publisher"],
      ["publisher", "database"],
      ["scheduler", "reports"],
      ["database", "reports"],
      ["portal", "validator"],
    ],
  },

  {
    id: "slack-media-desk",
    index: "04",
    name: "Slack Media Desk Agent",
    arabicName: "وكيل المكتب الإعلامي",
    column: "Slack",

    triggers:
      "Manager @mentions the bot",

    steps:
      "Agent invokes tools (match data, sponsor rules, playbook search, draft validator), drafts copy in-thread, and posts Approve / Request Changes / Reject buttons in the same thread.",

    stages: [
      "Manager request",
      "Agent tool invocation",
      "Retrieve match data",
      "Search sponsor playbook",
      "Draft and validate",
      "Return review actions",
    ],

    tables: [
      "matches",
      "sponsors",
      "approvals",
      "audit_log",
    ],

    edges: [
      ["slack", "n8n"],
      ["n8n", "agents"],
      ["database", "agents"],
      ["rag", "agents"],
      ["agents", "validator"],
      ["validator", "slack"],
      ["slack", "human"],
    ],
  },

  {
    id: "playbook-ingestion",
    index: "05",
    name: "Playbook Ingestion",
    arabicName: "معالجة دليل الرعاة",
    column: "Portal",

    triggers:
      "Playbook PDF upload",

    steps:
      "Upload PDF → extract text → chunk → embed → store in pgvector; run once per playbook update.",

    stages: [
      "Upload sponsor PDF",
      "Extract text",
      "Split into chunks",
      "Create embeddings",
      "Store in pgvector",
    ],

    tables: [
      "playbook_chunks",
      "storage.playbooks",
    ],

    edges: [
      ["portal", "n8n"],
      ["n8n", "rag"],
      ["rag", "database"],
    ],
  },
];


/* ========================================
   CONNECTION HELPERS
   ======================================== */

const ALL_EDGES = Array.from(
  new Map(
    WORKFLOWS.flatMap((workflow) => workflow.edges)
      .map((edge) => [
        `${edge[0]}-${edge[1]}`,
        edge,
      ])
  ).values()
);

function edgePath(edge: Edge) {
  const source = NODES.find(
    (node) => node.id === edge[0]
  )!;

  const target = NODES.find(
    (node) => node.id === edge[1]
  )!;

  const x1 = source.x * 10;
  const y1 = source.y * 5.2;

  const x2 = target.x * 10;
  const y2 = target.y * 5.2;

  const dx = x2 - x1;
  const dy = y2 - y1;

  const reverseExists = ALL_EDGES.some(
    ([from, to]) =>
      from === edge[1] && to === edge[0]
  );

  const curve = reverseExists ? 26 : 8;

  const length = Math.hypot(dx, dy) || 1;

  const mx =
    (x1 + x2) / 2 - (dy / length) * curve;

  const my =
    (y1 + y2) / 2 + (dx / length) * curve;

  return `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
}


/* ========================================
   ARCHITECTURE PAGE
   ======================================== */

export default function ArchitecturePage() {
  const { t, lang } = useI18n();

  const reducedMotion = useReducedMotion();

  const gradientId = useId().replace(/:/g, "");

  const arabic = lang === "ar";

  const tr = (en: string, ar: string) =>
    arabic ? ar : en;

  const [selectedId, setSelectedId] =
    useState(WORKFLOWS[0].id);

  const [selectedNode, setSelectedNode] =
    useState<NodeId | null>(null);

  const [animationEnabled, setAnimationEnabled] =
    useState(true);

  const selected =
    WORKFLOWS.find(
      (workflow) => workflow.id === selectedId
    ) ?? WORKFLOWS[0];

  const activeNodes = new Set(
    selected.edges.flatMap(
      ([from, to]) => [from, to]
    )
  );

  const activeEdges = new Set(
    selected.edges.map(
      ([from, to]) => `${from}-${to}`
    )
  );

  const nodeDetails = NODES.find(
    (node) => node.id === selectedNode
  );

  const shouldAnimate =
    animationEnabled && !reducedMotion;

  function selectWorkflow(id: string) {
    setSelectedId(id);
    setSelectedNode(null);
  }

  return (
    <div className="nexus-architecture">

      {/* HERO */}

      <section className="nexus-arch-hero">

        <div className="nexus-arch-hero-content">

          <span className="nexus-arch-eyebrow">
            <Network size={15} />
            NEXUS / SYSTEM INTELLIGENCE
          </span>

          <h1>
            Architecture{" "}
            <span>Command Center</span>
          </h1>

          <p>{t.architecture.subtitle}</p>

          <div className="nexus-arch-hero-tags">

            <span>
              <GitBranch size={14} />
              {WORKFLOWS.length} Workflows
            </span>

            <span>
              <Layers size={14} />
              {NODES.length} Logical Components
            </span>

            <span>
              <LockKeyhole size={14} />
              Human Approval Gate
            </span>

          </div>

        </div>

        <div
          className="nexus-arch-hero-orb"
          aria-hidden="true"
        >
          <div className="nexus-arch-orbit orbit-one" />
          <div className="nexus-arch-orbit orbit-two" />
          <div className="nexus-arch-orbit orbit-three" />

          <div className="nexus-arch-orb-core">
            <Network size={44} />
          </div>
        </div>

      </section>


      {/* WORKFLOW SELECTOR */}

      <section className="nexus-arch-workflows">

        {WORKFLOWS.map((workflow, index) => {
          const active =
            selected.id === workflow.id;

          return (
            <motion.button
              key={workflow.id}
              type="button"
              initial={
                reducedMotion
                  ? false
                  : { opacity: 0, y: 10 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.35,
                delay: reducedMotion
                  ? 0
                  : index * 0.05,
              }}
              aria-pressed={active}
              className={`nexus-arch-workflow ${
                active ? "is-active" : ""
              }`}
              onClick={() =>
                selectWorkflow(workflow.id)
              }
            >

              <div className="nexus-arch-workflow-top">

                <span>{workflow.index}</span>

                <span>{workflow.column}</span>

              </div>

              <strong>
                {arabic
                  ? workflow.arabicName
                  : workflow.name}
              </strong>

              <span className="nexus-arch-workflow-bottom">

                {workflow.stages.length} Stages

                <ArrowRight size={15} />

              </span>

              {active && (
                <motion.span
                  layoutId={
                    reducedMotion
                      ? undefined
                      : "architecture-active-workflow"
                  }
                  className="nexus-arch-workflow-active"
                />
              )}

            </motion.button>
          );
        })}

      </section>


      {/* INTERACTIVE MAP */}

      <section className="nexus-arch-map-card">

        <header className="nexus-arch-map-header">

          <div>

            <span className="nexus-arch-eyebrow">
              <Activity size={13} />
              SYSTEM TOPOLOGY
            </span>

            <h2>
              {tr(
                "Interactive Architecture",
                "البنية التفاعلية للنظام"
              )}
            </h2>

            <p>
              {tr(
                "Select a component to inspect its role.",
                "اختر أحد المكونات لاستعراض وظيفته."
              )}
            </p>

          </div>

          <button
            type="button"
            className={`nexus-arch-motion-toggle ${
              shouldAnimate ? "enabled" : ""
            }`}
            aria-pressed={shouldAnimate}
            disabled={Boolean(reducedMotion)}
            onClick={() =>
              setAnimationEnabled(
                (value) => !value
              )
            }
          >
            <Zap size={15} />

            {shouldAnimate
              ? "Motion On"
              : "Motion Off"}

            <span />
          </button>

        </header>


        <div
          className={`nexus-arch-map ${
            shouldAnimate
              ? "motion-enabled"
              : ""
          }`}
          dir="ltr"
        >

          {/* BACKGROUND GRID */}

          <div
            className="nexus-arch-map-grid"
            aria-hidden="true"
          />

          <div
            className="nexus-arch-map-glow"
            aria-hidden="true"
          />


          {/* SVG CONNECTIONS */}

          <svg
            className="nexus-arch-connections"
            viewBox="0 0 1000 520"
            preserveAspectRatio="none"
            aria-hidden="true"
          >

            <defs>

              <linearGradient id={gradientId}>

                <stop
                  offset="0%"
                  stopColor="#1764C0"
                />

                <stop
                  offset="55%"
                  stopColor="#00BFF3"
                />

                <stop
                  offset="100%"
                  stopColor="#37E6B0"
                />

              </linearGradient>

            </defs>

            {ALL_EDGES.map((edge, index) => {
              const key =
                `${edge[0]}-${edge[1]}`;

              const active =
                activeEdges.has(key);

              const path = edgePath(edge);

              return (
                <g key={key}>

                  <path
                    d={path}
                    fill="none"
                    stroke={
                      active
                        ? `url(#${gradientId})`
                        : "#17445E"
                    }
                    strokeWidth={
                      active ? 2.2 : 1
                    }
                    strokeOpacity={
                      active ? 0.85 : 0.22
                    }
                    strokeDasharray={
                      active ? undefined : "5 8"
                    }
                  />

                  {active && shouldAnimate && (

                    <>

                      <path
                        d={path}
                        fill="none"
                        stroke="#A5E7FF"
                        strokeWidth="1.5"
                        strokeDasharray="4 22"
                        className="nexus-arch-flow-line"
                      />

                      <circle
                        r="3.5"
                        fill="#76F5CF"
                        className="nexus-arch-particle"
                      >

                        <animateMotion
                          path={path}
                          dur="3s"
                          begin={`${index * 0.22}s`}
                          repeatCount="indefinite"
                        />

                      </circle>

                    </>

                  )}

                </g>
              );
            })}

          </svg>


          {/* INTERACTIVE NODES */}

          {NODES.map((node) => {
            const Icon = node.icon;

            const active =
              activeNodes.has(node.id);

            const inspected =
              selectedNode === node.id;

            return (
              <div
                key={node.id}
                className="nexus-arch-node-position"
                style={{
                  left: `${node.x}%`,
                  top: `${node.y}%`,
                }}
              >

                <motion.button
                  type="button"
                  whileHover={
                    reducedMotion
                      ? undefined
                      : { y: -4 }
                  }
                  whileTap={
                    reducedMotion
                      ? undefined
                      : { scale: 0.97 }
                  }
                  aria-pressed={inspected}
                  onClick={() =>
                    setSelectedNode(
                      inspected ? null : node.id
                    )
                  }
                  className={`nexus-arch-node ${
                    active ? "is-active" : ""
                  } ${
                    inspected ? "is-inspected" : ""
                  }`}
                >

                  <div className="nexus-arch-node-top">

                    <span
                      className="nexus-arch-node-icon"
                      style={{
                        color: node.color,
                      }}
                    >
                      <Icon size={21} />
                    </span>

                    <span
                      className="nexus-arch-node-dot"
                      style={{
                        backgroundColor: active
                          ? node.color
                          : "#547084",
                      }}
                    />

                  </div>

                  <strong>{node.name}</strong>

                  <small>{node.subtitle}</small>

                </motion.button>

              </div>
            );
          })}

          <div className="nexus-arch-map-label">
            NEXUS SYSTEM TOPOLOGY / V01
          </div>

        </div>


        {/* MOBILE COMPONENT LIST */}

        <div className="nexus-arch-mobile-nodes">

          {NODES.map((node) => {
            const Icon = node.icon;

            return (
              <button
                key={node.id}
                type="button"
                aria-pressed={
                  selectedNode === node.id
                }
                className={
                  activeNodes.has(node.id)
                    ? "active"
                    : ""
                }
                onClick={() =>
                  setSelectedNode(
                    selectedNode === node.id
                      ? null
                      : node.id
                  )
                }
              >
                <Icon
                  size={18}
                  style={{ color: node.color }}
                />

                <span>{node.name}</span>
              </button>
            );
          })}

        </div>


        {/* NODE INSPECTOR */}

        <AnimatePresence mode="wait">

          {nodeDetails && (

            <motion.div
              key={nodeDetails.id}
              initial={
                reducedMotion
                  ? false
                  : { opacity: 0, y: 8 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                reducedMotion
                  ? undefined
                  : { opacity: 0, y: -5 }
              }
              className="nexus-arch-inspector"
            >

              <nodeDetails.icon
                size={25}
                style={{
                  color: nodeDetails.color,
                }}
              />

              <div>

                <strong>{nodeDetails.name}</strong>

                <p>{nodeDetails.description}</p>

              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedNode(null)
                }
              >
                Close
              </button>

            </motion.div>

          )}

        </AnimatePresence>


        <footer className="nexus-arch-map-footer">

          <span>

            <i className="active-dot" />

            Selected workflow component

          </span>

          <span>

            <i />

            Other components

          </span>

          <span>

            Conceptual flow · Not live telemetry

          </span>

        </footer>

      </section>


      {/* SELECTED WORKFLOW DETAILS */}

      <AnimatePresence mode="wait">

        <motion.section
          key={selected.id}
          initial={
            reducedMotion
              ? false
              : { opacity: 0, y: 12 }
          }
          animate={{ opacity: 1, y: 0 }}
          exit={
            reducedMotion
              ? undefined
              : { opacity: 0, y: -8 }
          }
          transition={{
            duration: reducedMotion ? 0 : 0.3,
          }}
          className="nexus-arch-detail"
        >

          <header>

            <span className="nexus-arch-eyebrow">
              WORKFLOW / {selected.index}
            </span>

            <h2>
              {arabic
                ? selected.arabicName
                : selected.name}
            </h2>

            <p>{selected.steps}</p>

          </header>


          <div className="nexus-arch-trigger">

            <Zap size={22} />

            <div>

              <small>WORKFLOW TRIGGERS</small>

              <p>{selected.triggers}</p>

            </div>

          </div>


          <h3>Execution Stages</h3>

          <div className="nexus-arch-stages">

            {selected.stages.map((stage, index) => (

              <motion.div
                key={stage}
                initial={
                  reducedMotion
                    ? false
                    : {
                        opacity: 0,
                        x: -8,
                      }
                }
                animate={{
                  opacity: 1,
                  x: 0,
                }}
                transition={{
                  delay: reducedMotion
                    ? 0
                    : index * 0.04,
                }}
                className="nexus-arch-stage"
              >

                <span>
                  {String(index + 1).padStart(2, "0")}
                </span>

                <strong>{stage}</strong>

                {index <
                  selected.stages.length - 1 && (
                  <ArrowRight size={14} />
                )}

              </motion.div>

            ))}

          </div>


          <div className="nexus-arch-table-section">

            <h3>
              <Database size={17} />

              Data & Storage
            </h3>

            <div className="nexus-arch-tables">

              {selected.tables.map((table) => (

                <span key={table}>

                  <Database size={13} />

                  {table}

                </span>

              ))}

            </div>

          </div>

        </motion.section>

      </AnimatePresence>


      {/* SAFETY ARCHITECTURE */}

      <section className="nexus-arch-security">

        <div>

          <ShieldCheck size={25} />

          <strong>Grounded Content</strong>

          <p>
            Claims are checked against verified
            match data.
          </p>

        </div>

        <div>

          <Fingerprint size={25} />

          <strong>Sponsor Compliance</strong>

          <p>
            Sponsor rules, asset licensing and
            AI disclosure.
          </p>

        </div>

        <div>

          <LockKeyhole size={25} />

          <strong>Human Approval</strong>

          <p>
            Publishing requires a recorded
            human decision.
          </p>

        </div>

      </section>

    </div>
  );
}