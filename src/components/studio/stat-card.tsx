import React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  className?: string;
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  className,
}: StatCardProps) {
  return (
    <Card className={cn("p-4 sm:p-5", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--text-2)]">
          {label}
        </span>
        {icon ? <span className="text-[var(--text-3)]">{icon}</span> : null}
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-[var(--text)]">
        {value}
      </div>
      {hint ? (
        <div className="mt-1 text-[12px] text-[var(--text-3)]">{hint}</div>
      ) : null}
    </Card>
  );
}
