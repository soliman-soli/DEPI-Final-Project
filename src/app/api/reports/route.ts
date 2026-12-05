import { NextResponse } from "next/server";
import { listWeeklyReports } from "@/lib/data/studio-repository";

export async function GET() {
  try {
    const data = await listWeeklyReports();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load reports" },
      { status: 500 }
    );
  }
}
