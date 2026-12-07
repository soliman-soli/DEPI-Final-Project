import { cn } from "@/lib/utils";

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[6px] border border-[var(--border)] bg-[var(--elevated)]",
        className,
      )}
      {...props}
    />
  );
}

export { Skeleton };
