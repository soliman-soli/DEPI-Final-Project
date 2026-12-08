"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function RouteError({
  error,
  reset,
  title = "Unable to load workspace view",
}: {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
}) {
  useEffect(() => {
    console.error("Route error boundary:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl py-10">
      <Card className="border-[var(--danger)]/40 bg-[var(--panel)]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base text-[var(--danger-text)]">
            <AlertTriangle className="h-5 w-5" />
            <span>{title}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-xs text-[var(--text-2)]">
          <p>{error.message || "An unexpected error occurred while rendering this page."}</p>
          {error.digest && (
            <div className="font-mono text-[11px] text-[var(--text-3)]">
              Digest: {error.digest}
            </div>
          )}
          <Button size="sm" onClick={() => reset()}>
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
