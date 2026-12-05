import { cn } from "@/lib/utils";

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-[10px] bg-[color-mix(in_srgb,var(--border)_65%,transparent)]",
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
