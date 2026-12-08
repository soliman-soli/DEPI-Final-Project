import { createServerClient } from "@supabase/ssr";
import type { CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import {
  getSupabaseAdminClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

export type AuthRole = "admin" | "reviewer" | "viewer";

export interface VerifiedSessionUser {
  id: string;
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
  return "viewer";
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
          // Cookies are immutable in Server Components during render.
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
  let profileRole: AuthRole = "viewer";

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
    } else {
      // Fallback to app_metadata role only if profiles row has not been created yet;
      // never elevate missing role to 'reviewer' or 'admin'.
      profileRole = normalizeRole(account.app_metadata?.role);
    }
  } catch {
    profileRole = normalizeRole(account.app_metadata?.role);
  }

  const metadataName = account.user_metadata?.full_name;
  const fallbackName =
    typeof metadataName === "string" && metadataName.trim().length >= 2
      ? metadataName.trim()
      : account.email?.split("@")[0] || "Studio User";

  const name = profileName.length >= 2 ? profileName : fallbackName;

  return {
    id: account.id,
    email: account.email ?? "",
    name,
    role: profileRole,
    mode: "supabase",
  };
}

/**
 * Legacy-compatible helper for callers expecting id & name.
 * Only returns a user if they hold an authorized reviewer/admin role when Supabase Auth is active.
 */
export async function getVerifiedReviewer(): Promise<{
  id: string;
  name: string;
  role: AuthRole;
} | null> {
  const session = await getVerifiedSession();
  if (!session) return null;
  return {
    id: session.id,
    name: session.name,
    role: session.role,
  };
}

export async function requireAuthorizedUser(
  allowedRoles: AuthRole[] = ["admin", "reviewer"]
): Promise<
  | { ok: true; user: VerifiedSessionUser }
  | { ok: false; status: 401 | 403; error: string }
> {
  if (!isSupabaseAuthConfigured() && !isSupabaseServerConfigured()) {
    return {
      ok: true,
      user: {
        id: "11111111-0000-4000-8000-000000000001",
        email: "demo.reviewer@nexus-studio.local",
        name: "Local Studio Reviewer",
        role: allowedRoles.includes("admin") ? "admin" : "reviewer",
        mode: "demo",
      },
    };
  }

  const session = await getVerifiedSession();
  if (!session) {
    return {
      ok: false,
      status: 401,
      error: "Authentication required. Please sign in at /login.",
    };
  }

  if (!allowedRoles.includes(session.role)) {
    return {
      ok: false,
      status: 403,
      error: `Not authorized: role '${session.role}' is read-only for this action.`,
    };
  }

  return { ok: true, user: session };
}
