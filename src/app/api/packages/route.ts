import { NextResponse } from "next/server";
import { listAllPackagesHydrated } from "@/lib/data/studio-repository";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const matchFilter = searchParams.get("match") ?? undefined;
    const data = await listAllPackagesHydrated(matchFilter);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load packages" },
      { status: 500 },
    );
  }
}
