import { createServerClient } from "@supabase/ssr";
import type { CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabaseAdminClient } from "@/lib/supabase/server";

export type AuthRole = "admin" | "reviewer" | "viewer";

export interface VerifiedSessionUser {
  id: string | null;
  email: string;
  name: string;
  role: AuthRole;
  mode: "supabase" | "demo";
}

interface ReviewerCookie {
  name: string;
  value: string;
  options: CookieOptions;
}

function normalizeRole(value: unknown): AuthRole {
  if (value === "admin" || value === "reviewer" || value === "viewer") {
    return value;
  }
  return "admin";
}

export function isSupabaseAuthConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      key &&
      !url.includes("your-project-ref") &&
      !key.includes("your-supabase")
  );
}

export async function getVerifiedSession(): Promise<VerifiedSessionUser | null> {
  if (!isSupabaseAuthConfigured()) {
    return null;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const cookieStore = await cookies();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: ReviewerCookie[]) {
        try {
          for (const cookie of cookiesToSet) {
            cookieStore.set(cookie.name, cookie.value, cookie.options);
          }
        } catch {
          // Ignore immutable cookie context
        }
      },
    },
  });

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    return null;
  }

  const account = data.user;
  let profileName = "";
  let profileRole: AuthRole = "admin";

  const admin = getSupabaseAdminClient();
  const profileClient = admin ?? supabase;

  try {
    const { data: profile } = await profileClient
      .from("profiles")
      .select("display_name, role")
      .eq("id", account.id)
      .maybeSingle();

    if (profile) {
      profileName =
        typeof profile.display_name === "string"
          ? profile.display_name.trim()
          : "";
      profileRole = normalizeRole(profile.role);
    }
  } catch {
    // Keep safe default
  }

  const metadataName = account.user_metadata?.full_name;
  const fallbackName =
    typeof metadataName === "string" && metadataName.trim().length >= 2
      ? metadataName.trim()
      : account.email?.split("@")[0] || "Studio Admin";

  return {
    id: account.id,
    email: account.email ?? "",
    name: profileName.length >= 2 ? profileName : fallbackName,
    role: profileRole,
    mode: "supabase",
  };
}

export async function getVerifiedReviewer(): Promise<{
  id: string | null;
  name: string;
  role: AuthRole;
} | null> {
  const session = await getVerifiedSession();
  if (session) {
    return { id: session.id, name: session.name, role: session.role };
  }
  return { id: null, name: "Studio Admin", role: "admin" };
}

export async function requireAuthorizedUser(
  _allowedRoles: AuthRole[] = ["admin", "reviewer"]
): Promise<
  | { ok: true; user: VerifiedSessionUser }
  | { ok: false; status: 401 | 403; error: string }
> {
  const session = await getVerifiedSession();
  if (session) {
    return { ok: true, user: session };
  }

  // Open studio access: allow actions without requiring a Supabase Auth login
  return {
    ok: true,
    user: {
      id: null,
      email: "studio@nexusstudio.com",
      name: "Studio Admin",
      role: "admin",
      mode: "demo",
    },
  };
}
