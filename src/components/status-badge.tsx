import React from "react";
import { Badge } from "@/components/ui/badge";
import type { PackageStatus } from "@/lib/supabase/types";

const STATUS_LABELS: Record<string, string> = {
  published: "Published",
  approved: "Approved",
  in_review: "Review",
  pending_review: "Pending Review",
  changes_requested: "Revising",
  needs_attention: "Needs Attention",
  rejected: "Rejected",
  blocked: "Blocked",
  passed: "Passed",
  drafting: "Drafting",
};

export function StatusPill({
  status,
  label,
}: {
  status: PackageStatus | string;
  label?: string;
}) {
  const key = status.toLowerCase();
  const display = label ?? STATUS_LABELS[key] ?? status.replace(/_/g, " ");

  switch (key) {
    case "published":
    case "approved":
    case "passed":
      return (
        <Badge variant="success" dotColor="success">
          {display}
        </Badge>
      );
    case "in_review":
    case "pending_review":
    case "drafting":
      return (
        <Badge variant="accent" dotColor="info">
          {display}
        </Badge>
      );
    case "changes_requested":
    case "needs_attention":
      return (
        <Badge variant="warning" dotColor="warning">
          {display}
        </Badge>
      );
    case "rejected":
    case "blocked":
      return (
        <Badge variant="danger" dotColor="danger">
          {display}
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" dotColor="muted">
          {display}
        </Badge>
      );
  }
}

export function StatusBadge({ status }: { status: PackageStatus | string }) {
  return <StatusPill status={status} />;
}
