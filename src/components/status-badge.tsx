import React from "react";
import { Badge } from "@/components/ui/badge";
import type { PackageStatus } from "@/lib/supabase/types";

export function StatusBadge({ status }: { status: PackageStatus | string }) {
  switch (status) {
    case "published":
    case "approved":
      return <Badge variant="default">{status.replace("_", " ")}</Badge>;
    case "in_review":
    case "drafting":
      return <Badge variant="accent">{status.replace("_", " ")}</Badge>;
    case "changes_requested":
      return <Badge variant="warning">{status.replace("_", " ")}</Badge>;
    case "rejected":
      return <Badge variant="danger">{status.replace("_", " ")}</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}
