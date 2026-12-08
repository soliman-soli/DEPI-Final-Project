"use client";

import { RouteError } from "@/components/studio/route-error";

export default function MediaDeskError({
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
      title="Media Desk failed to load"
    />
  );
}
