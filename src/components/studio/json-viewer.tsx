"use client";

import React from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n/context";

export function JsonViewer({
  data,
  title,
}: {
  data: unknown;
  title?: string;
}) {
  const { t } = useI18n();
  const formatted = JSON.stringify(data, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatted);
      toast.success(t.common.copied);
    } catch {
      toast.error("Copy unavailable");
    }
  };

  return (
    <div className="overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--panel)]">
      {title ? (
        <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2.5">
          <span className="text-[13px] font-semibold text-[var(--text)]">
            {title}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void handleCopy()}
            aria-label="Copy JSON"
          >
            <Copy className="h-3.5 w-3.5" />
          </Button>
        </div>
      ) : null}
      <pre dir="ltr" className="max-h-96 overflow-auto bg-[var(--canvas)] p-4 text-left font-mono text-[12px] leading-relaxed text-[var(--text-2)]">
        {formatted}
      </pre>
    </div>
  );
}
