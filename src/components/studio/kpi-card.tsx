import React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
  chip?: React.ReactNode;
  caption?: string;
  className?: string;
}

export function KpiCard({
  label,
  value,
  icon,
  chip,
  caption,
  className,
}: KpiCardProps) {
  return (
    <Card className={cn("flex flex-col justify-between p-4", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--text-2)]">
          {label}
        </span>
        {icon ? <span className="text-[var(--text-3)]">{icon}</span> : null}
      </div>

      <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
        <span className="text-2xl font-semibold leading-none tracking-tight tabular-nums text-[var(--text)]">
          {value}
        </span>
        {chip ? (
          <span className="font-mono text-[11px] font-medium text-[var(--text-3)]">
            {chip}
          </span>
        ) : null}
      </div>

      {caption ? (
        <div className="mt-2 truncate text-[11px] text-[var(--text-3)]">
          {caption}
        </div>
      ) : null}
    </Card>
  );
}
