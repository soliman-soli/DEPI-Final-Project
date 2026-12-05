import { NextResponse } from "next/server";
import { listMatchesWithPackages } from "@/lib/data/studio-repository";

export async function GET() {
  try {
    const data = await listMatchesWithPackages();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to list matches" },
      { status: 500 }
    );
  }
}
