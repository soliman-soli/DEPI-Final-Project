import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[6px] border px-2 py-0.5 text-xs font-medium tabular-nums transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-[var(--border)] bg-[var(--elevated)] text-[var(--text)]",
        primary:
          "border-[color-mix(in_srgb,var(--primary)_30%,var(--border))] bg-[color-mix(in_srgb,var(--primary)_12%,var(--panel))] text-[var(--primary)]",
        success:
          "border-[var(--border)] bg-[color-mix(in_srgb,var(--success)_10%,var(--panel))] text-[var(--success-text)]",
        accent:
          "border-[var(--border)] bg-[color-mix(in_srgb,var(--accent)_10%,var(--panel))] text-[var(--accent)]",
        warning:
          "border-[var(--border)] bg-[color-mix(in_srgb,var(--warning)_10%,var(--panel))] text-[var(--warning-text)]",
        danger:
          "border-[var(--border)] bg-[color-mix(in_srgb,var(--danger)_10%,var(--panel))] text-[var(--danger-text)]",
        outline: "border-[var(--border)] bg-transparent text-[var(--text-2)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  dotColor?: "primary" | "success" | "warning" | "danger" | "info" | "muted";
}

function Badge({ className, variant, dotColor, children, ...props }: BadgeProps) {
  const dotClass =
    dotColor === "primary"
      ? "bg-[var(--primary)]"
      : dotColor === "success"
        ? "bg-[var(--success)]"
        : dotColor === "warning"
          ? "bg-[var(--warning)]"
          : dotColor === "danger"
            ? "bg-[var(--danger)]"
            : dotColor === "info"
              ? "bg-[var(--info)]"
              : dotColor === "muted"
                ? "bg-[var(--text-3)]"
                : null;

  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props}>
      {dotClass ? <span className={cn("h-1.5 w-1.5 rounded-full", dotClass)} /> : null}
      {children}
    </div>
  );
}

export { Badge, badgeVariants };
