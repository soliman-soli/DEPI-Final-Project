import { cn } from "@/lib/utils";

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-shimmer rounded-[8px] border border-[var(--border)]",
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
