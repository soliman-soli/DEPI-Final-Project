import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  actions,
  backHref,
  backLabel,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-4",
        className,
      )}
    >
      <div className="min-w-0 space-y-1">
        {backHref ? (
          <Button asChild variant="ghost" size="sm" className="-ms-2 mb-1 px-2">
            <Link href={backHref}>
              <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
              <span>{backLabel ?? "Back"}</span>
            </Link>
          </Button>
        ) : null}
        <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-[var(--text)]">
          {title}
        </h1>
        {subtitle ? (
          <p className="text-[13px] text-[var(--text-2)]">{subtitle}</p>
        ) : null}
      </div>

      {actions ? (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
