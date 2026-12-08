"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import {
  getSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

export type AuthRole = "admin" | "reviewer" | "viewer";

export interface ReviewerUser {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
  mode: "supabase" | "demo";
}

const OPEN_STUDIO_USER: ReviewerUser = {
  id: "",
  name: "Studio Admin",
  email: "studio@nexusstudio.com",
  role: "admin",
  mode: "demo",
};

interface AuthContextValue {
  user: ReviewerUser | null;
  loading: boolean;
  isAuthorizedReviewer: boolean;
  signInDemo: (name?: string) => void;
  signInWithEmail: (
    email: string,
    password: string
  ) => Promise<{ error?: string }>;
  signInWithMagicLink: (
    email: string,
    nextPath?: string
  ) => Promise<{ error?: string }>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const DEMO_USER_KEY = "matchday-studio-demo-reviewer";

function normalizeRole(value: unknown): AuthRole {
  if (value === "admin" || value === "reviewer" || value === "viewer") {
    return value;
  }
  return "admin";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ReviewerUser | null>(OPEN_STUDIO_USER);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const hydrateSupabaseUser = useCallback(
    async (authUser: User): Promise<ReviewerUser> => {
      const supabase = getSupabaseBrowserClient();
      let displayName =
        (authUser.user_metadata?.full_name as string | undefined)?.trim() ||
        authUser.email?.split("@")[0] ||
        "Studio Admin";
      let role: AuthRole = "admin";

      if (supabase) {
        try {
          const { data: profile } = await supabase
            .from("profiles")
            .select("display_name, role")
            .eq("id", authUser.id)
            .maybeSingle();

          if (profile) {
            if (
              typeof profile.display_name === "string" &&
              profile.display_name.trim().length >= 2
            ) {
              displayName = profile.display_name.trim();
            }
            role = normalizeRole(profile.role);
          }
        } catch {
          // Keep default
        }
      }

      return {
        id: authUser.id,
        name: displayName,
        email: authUser.email ?? "",
        role,
        mode: "supabase",
      };
    },
    []
  );

  const refreshProfile = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !isSupabaseBrowserConfigured()) return;
    const { data, error } = await supabase.auth.getUser();
    if (!error && data.user) {
      setUser(await hydrateSupabaseUser(data.user));
    } else {
      setUser(OPEN_STUDIO_USER);
    }
  }, [hydrateSupabaseUser]);

  useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();

    if (supabase && isSupabaseBrowserConfigured()) {
      const init = async () => {
        try {
          const { data, error } = await supabase.auth.getUser();
          if (active && !error && data.user) {
            const hydrated = await hydrateSupabaseUser(data.user);
            if (active) setUser(hydrated);
            return;
          }
        } catch {
          // Open studio access fallback
        }
        if (active) {
          setUser(OPEN_STUDIO_USER);
          setLoading(false);
        }
      };

      void init();

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (!active) return;
        if (session?.user) {
          const hydrated = await hydrateSupabaseUser(session.user);
          if (active) setUser(hydrated);
        } else {
          setUser(OPEN_STUDIO_USER);
        }
      });

      return () => {
        active = false;
        subscription.unsubscribe();
      };
    }

    try {
      const raw = window.localStorage.getItem(DEMO_USER_KEY);
      if (active && raw) {
        setUser(JSON.parse(raw) as ReviewerUser);
      }
    } catch {
      window.localStorage.removeItem(DEMO_USER_KEY);
    }
    if (active) setLoading(false);

    return () => {
      active = false;
    };
  }, [hydrateSupabaseUser]);

  const signInDemo = (name = "Studio Admin") => {
    const demoUser: ReviewerUser = {
      id: "",
      name,
      email: "studio@nexusstudio.com",
      role: "admin",
      mode: "demo",
    };
    window.localStorage.setItem(DEMO_USER_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
  };

  const signInWithEmail = async (
    email: string,
    password: string
  ): Promise<{ error?: string }> => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !isSupabaseBrowserConfigured()) {
      signInDemo(email.split("@")[0] || "Studio Admin");
      return {};
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error || !data.user) {
      return { error: error?.message ?? "Authentication failed" };
    }
    window.localStorage.removeItem(DEMO_USER_KEY);
    setUser(await hydrateSupabaseUser(data.user));
    router.refresh();
    return {};
  };

  const signInWithMagicLink = async (
    email: string,
    nextPath = "/approvals"
  ): Promise<{ error?: string }> => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !isSupabaseBrowserConfigured()) {
      return { error: "Magic links require live Supabase configuration." };
    }
    const safeNext =
      nextPath.startsWith("/") && !nextPath.startsWith("//")
        ? nextPath
        : "/approvals";
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/login?next=${encodeURIComponent(safeNext)}` },
    });
    if (error) return { error: error.message };
    return {};
  };

  const signOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase && isSupabaseBrowserConfigured()) {
      await supabase.auth.signOut();
    }
    window.localStorage.removeItem(DEMO_USER_KEY);
    setUser(OPEN_STUDIO_USER);
    router.refresh();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthorizedReviewer: true,
        signInDemo,
        signInWithEmail,
        signInWithMagicLink,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
