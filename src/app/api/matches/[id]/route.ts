import { NextResponse } from "next/server";
import { getMatchDetail } from "@/lib/data/studio-repository";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const data = await getMatchDetail(id);
    if (!data.match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load match" },
      { status: 500 }
    );
  }
}
