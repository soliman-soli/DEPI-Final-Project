import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[65vh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="rounded-md border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent)]">
        404
      </span>
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
        Page not found
      </h1>
      <p className="text-sm text-[var(--text-2)]">
        This studio view does not exist. Return to the dashboard or home overview.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link href="/dashboard">
          <Button>
            <span>Open dashboard</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
        <Link href="/">
          <Button variant="secondary">Return home</Button>
        </Link>
      </div>
    </section>
  );
}
