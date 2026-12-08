
import { createServerClient } from "@supabase/ssr";
import type { CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

interface ReviewerCookie {
  name: string;
  value: string;
  options: CookieOptions;
}

export async function getVerifiedReviewer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (
    !url ||
    !key ||
    url.includes("your-project-ref") ||
    key.includes("your-supabase")
  ) {
    return null;
  }

  const cookieStore = await cookies();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },

      setAll(cookiesToSet: ReviewerCookie[]) {
        for (const cookie of cookiesToSet) {
          cookieStore.set(
            cookie.name,
            cookie.value,
            cookie.options
          );
        }
      },
    },
  });

  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return null;
  }

  const account = data.user;

  const metadataName = account.user_metadata?.full_name;

  const name =
    typeof metadataName === "string" &&
    metadataName.trim().length >= 2
      ? metadataName.trim()
      : account.email?.split("@")[0] || "Studio Reviewer";

  return {
    id: account.id,
    name: name.length >= 2 ? name : "Studio Reviewer",
  };
}
