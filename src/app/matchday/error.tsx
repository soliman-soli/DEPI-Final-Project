"use client";

import { RouteError } from "@/components/studio/route-error";

export default function MatchdayError({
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
      title="Matchday Studio encountered an error"
    />
  );
}
