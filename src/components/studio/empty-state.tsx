import React from "react";
import { Inbox } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  message: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, message, action }: EmptyStateProps) {
  return (
    <div className="nxf-empty">
      <div className="nxf-empty-icon">
        {icon ?? <Inbox className="h-4 w-4" />}
      </div>
      <p className="max-w-sm text-[13px] text-[var(--text-2)]">{message}</p>
      {action ? <div>{action}</div> : null}
    </div>
  );
}
