import React from "react";
import { Inbox } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  message: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, message, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[var(--border)] bg-[var(--panel)] px-6 py-10 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--elevated)] text-[var(--text-3)]">
        {icon ?? <Inbox className="h-4 w-4" />}
      </div>
      <p className="max-w-sm text-[13px] text-[var(--text-2)]">{message}</p>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
