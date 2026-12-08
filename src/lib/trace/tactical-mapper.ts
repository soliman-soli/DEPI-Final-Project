import type {
  ExecutionTraceStep,
  TraceStatus,
} from "@/lib/trace/types";

export type AgentId =
  | "research"
  | "writer"
  | "editor"
  | "designer";

export type AgentStatus =
  | TraceStatus
  | "unknown";

export type AgentStepMap = Partial<
  Record<AgentId, ExecutionTraceStep>
>;

const TRACE_AGENT_MAP: Record<string, AgentId> = {
  "research-agent": "research",
  "match-stats-researcher": "research",
  "demo-prepare-research-input": "research",

  "writer-agent": "writer",
  "social-writer": "writer",
  "draft-bilingual-variants": "writer",

  "editor-agent": "editor",
  "compliance-editor": "editor",
  "check-sponsor-and-grounding": "editor",

  "designer-agent": "designer",
  "visual-brief-agent": "designer",
  "demo-prepare-design-brief": "designer",
};

export function identifyAgent(
  step: ExecutionTraceStep
): AgentId | null {
  const exactMatch =
    TRACE_AGENT_MAP[step.id.toLowerCase()];

  if (exactMatch) {
    return exactMatch;
  }

  const text =
    `${step.id} ${step.title}`.toLowerCase();

  if (
    /\b(researcher|research-agent|match-stats-researcher)\b/.test(
      text
    )
  ) {
    return "research";
  }

  if (
    /\b(writer|social-writer|writer-agent)\b/.test(
      text
    )
  ) {
    return "writer";
  }

  if (
    /\b(editor|compliance-editor|editor-agent)\b/.test(
      text
    )
  ) {
    return "editor";
  }

  if (
    /\b(designer|visual-brief-agent|designer-agent)\b/.test(
      text
    )
  ) {
    return "designer";
  }

  return null;
}

export function mapAgentSteps(
  steps: ExecutionTraceStep[]
): AgentStepMap {
  const agents: AgentStepMap = {};

  for (const step of steps) {
    const agent = identifyAgent(step);

    if (agent) {
      agents[agent] = step;
    }
  }

  return agents;
}

export function getRecordedRewriteRounds(
  steps: ExecutionTraceStep[]
): number | null {
  for (const step of [...steps].reverse()) {
    const value =
      step.evidence?.rewriteRounds ??
      step.evidence?.rewrite_rounds;

    if (
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 0
    ) {
      return value;
    }
  }

  return null;
}

export function getApprovalState(
  steps: ExecutionTraceStep[]
): string {
  const approvalStep = [...steps]
    .reverse()
    .find(
      (step) => step.id === "queue-for-approval"
    );

  if (!approvalStep) {
    return "Not reported";
  }

  if (
    approvalStep.status === "failed" ||
    approvalStep.status === "blocked"
  ) {
    return "Blocked";
  }

  const status = approvalStep.evidence?.status;

  switch (status) {
    case "in_review":
      return "Awaiting human review";

    case "changes_requested":
      return "Changes requested";

    case "rejected":
      return "Rejected";

    case "approved":
      return "Approval recorded";

    case "published":
      return "Published";

    case "drafting":
      return "Preparing package";

    default:
      return "Human approval required";
  }
}