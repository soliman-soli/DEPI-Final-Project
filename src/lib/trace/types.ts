export type TraceLayer =
  | "Portal"
  | "n8n workflow"
  | "Supabase DB trigger"
  | "Storage"
  | "Database";

export type TraceStatus = "pending" | "running" | "done" | "blocked" | "failed";

export interface ExecutionTraceStep {
  id: string;
  title: string;
  layer: TraceLayer;
  status: TraceStatus;
  durationMs: number;
  evidence?: Record<string, unknown>;
}
