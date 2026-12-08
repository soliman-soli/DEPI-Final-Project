"use client";

import { RouteError } from "@/components/studio/route-error";

export default function ApprovalsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      error={error}
      reset={reset}
      title="Approvals workspace could not be loaded"
    />
  );
}
