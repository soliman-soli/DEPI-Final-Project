import { NextResponse } from "next/server";
import { checkOutboxRateLimit } from "@/lib/outbox/validation";

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

export function enforceRateLimit(
  req: Request,
  bucketPrefix: string,
  limit = 40,
  windowMs = 60_000
): NextResponse | null {
  const ip = getClientIp(req);
  const res = checkOutboxRateLimit(`${bucketPrefix}:${ip}`, limit, windowMs);
  if (!res.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait before retrying." },
      { status: 429, headers: { "Retry-After": String(res.retryAfterSec) } }
    );
  }
  return null;
}
