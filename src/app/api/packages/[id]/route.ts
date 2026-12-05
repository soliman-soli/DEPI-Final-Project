import { NextResponse } from "next/server";
import { getPackageDetail } from "@/lib/data/studio-repository";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const result = await getPackageDetail(id);
    if (!result.data) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load package" },
      { status: 500 }
    );
  }
}
