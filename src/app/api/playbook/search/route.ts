import { NextResponse } from "next/server";
import {
  listPlaybookChunks,
  searchPlaybookChunks,
} from "@/lib/data/studio-repository";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") ?? "";
    const count = Number(searchParams.get("count") ?? "6");

    if (!q.trim()) {
      const all = await listPlaybookChunks();
      return NextResponse.json({
        source: all.source,
        totalChunks: all.items.length,
        items: all.items,
      });
    }

    const res = await searchPlaybookChunks(q, Number.isFinite(count) ? count : 6);
    const all = await listPlaybookChunks();
    return NextResponse.json({
      source: res.source,
      totalChunks: all.items.length,
      items: res.items,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Playbook search failed" },
      { status: 500 }
    );
  }
}
