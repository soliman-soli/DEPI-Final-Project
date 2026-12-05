import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[color-mix(in_srgb,var(--primary)_16%,transparent)] text-[var(--primary)]",
        accent:
          "border-transparent bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] text-[var(--accent)]",
        warning:
          "border-transparent bg-[color-mix(in_srgb,var(--warning)_20%,transparent)] text-[var(--warning)]",
        danger:
          "border-transparent bg-[color-mix(in_srgb,var(--danger)_16%,transparent)] text-[var(--danger)]",
        outline: "border-[var(--border)] text-[var(--muted)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
