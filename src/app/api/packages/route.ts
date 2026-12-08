import { NextResponse } from "next/server";
import { listAllPackagesHydrated } from "@/lib/data/studio-repository";

export async function GET() {
  try {
    const data = await listAllPackagesHydrated();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load packages" },
      { status: 500 },
    );
  }
}
