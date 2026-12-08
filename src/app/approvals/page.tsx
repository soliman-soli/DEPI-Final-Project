import { Suspense } from "react";
import { listAllPackagesHydrated } from "@/lib/data/studio-repository";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import ApprovalsClient from "./approvals-client";
import ApprovalsLoading from "./loading";

export const dynamic = "force-dynamic";

export default async function ApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ match?: string }>;
}) {
  const params = await searchParams;
  const initialMatchFilter = params.match ?? "all";
  const initialPackages = isSupabaseServerConfigured()
    ? (await listAllPackagesHydrated()).items
    : [];

  return (
    <Suspense fallback={<ApprovalsLoading />}>
      <ApprovalsClient
        initialPackages={initialPackages}
        initialMatchFilter={initialMatchFilter}
      />
    </Suspense>
  );
}
