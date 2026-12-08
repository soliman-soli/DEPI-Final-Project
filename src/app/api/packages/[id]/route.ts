import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { z } from "zod";
import { requireAuthorizedUser } from "@/lib/auth/server-reviewer";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { getPackageDetail } from "@/lib/data/studio-repository";
import { getStudioStore } from "@/lib/data/mock-store";
import {
  getSupabaseAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

const PatchVariantSchema = z.object({
  variantId: z.string().min(1),
  body: z.string().trim().min(1, "Draft text cannot be empty").max(5000),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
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
      { status: 500 },
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const limited = enforceRateLimit(req, "packages-patch", 40, 60_000);
    if (limited) return limited;
    const auth = await requireAuthorizedUser(["admin", "reviewer"]);
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id: packageId } = await context.params;
    const raw = await req.json();
    const parsed = PatchVariantSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid draft update",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const { variantId, body } = parsed.data;
    const editorName = auth.user.name;
    const supabase = getSupabaseAdminClient();

    if (supabase && isSupabaseServerConfigured()) {
      const { data: updated, error } = await supabase
        .from("post_variants")
        .update({ body, char_count: body.length })
        .eq("id", variantId)
        .eq("package_id", packageId)
        .select("*")
        .single();

      if (error || !updated) {
        return NextResponse.json(
          { error: error?.message ?? "Variant not found" },
          { status: 404 },
        );
      }

      await supabase.from("audit_log").insert({
        actor: editorName,
        action: "variant.edited",
        entity: "post_variants",
        entity_id: variantId,
        meta: {
          package_id: packageId,
          editor_id: auth.user.id,
          char_count: body.length,
        },
      });

      return NextResponse.json({ ok: true, mode: "live", variant: updated });
    }

    const store = getStudioStore();
    const variant = store.variants.find(
      (v) => v.id === variantId && v.package_id === packageId,
    );
    if (!variant) {
      return NextResponse.json({ error: "Variant not found" }, { status: 404 });
    }

    variant.body = body;
    variant.char_count = body.length;

    store.auditLogs.unshift({
      id: randomUUID(),
      actor: editorName,
      action: "variant.edited",
      entity: "post_variants",
      entity_id: variantId,
      meta: {
        package_id: packageId,
        platform: variant.platform,
        language: variant.language,
        char_count: body.length,
      },
      at: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, mode: "fallback", variant });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update draft" },
      { status: 500 },
    );
  }
}
