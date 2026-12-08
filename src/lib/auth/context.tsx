"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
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
const PROTECTED_PREFIXES = ["/approvals", "/schedule", "/media-desk"];

function normalizeRole(value: unknown): AuthRole {
  if (value === "admin" || value === "reviewer" || value === "viewer") {
    return value;
  }
  return "viewer";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ReviewerUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const hadSessionRef = useRef(false);
  const explicitSignOutRef = useRef(false);

  const hydrateSupabaseUser = useCallback(
    async (authUser: User): Promise<ReviewerUser> => {
      const supabase = getSupabaseBrowserClient();
      let displayName =
        (authUser.user_metadata?.full_name as string | undefined)?.trim() ||
        authUser.email?.split("@")[0] ||
        "Studio User";
      let role: AuthRole = normalizeRole(authUser.app_metadata?.role);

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
          // Keep safe default ('viewer' unless app_metadata says otherwise)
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
    if (error || !data.user) {
      setUser(null);
      return;
    }
    const hydrated = await hydrateSupabaseUser(data.user);
    hadSessionRef.current = true;
    setUser(hydrated);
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
            if (active) {
              hadSessionRef.current = true;
              setUser(hydrated);
              setLoading(false);
            }
            return;
          }
        } catch {
          // Ignore network glitches on bootstrap
        }
        if (active) {
          setUser(null);
          setLoading(false);
        }
      };

      void init();

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!active) return;

        if (event === "SIGNED_OUT" || !session?.user) {
          const wasSignedIn = hadSessionRef.current;
          const wasExplicit = explicitSignOutRef.current;
          hadSessionRef.current = false;
          explicitSignOutRef.current = false;
          setUser(null);
          setLoading(false);

          if (wasSignedIn && !wasExplicit) {
            toast.error("Your session expired. Please sign in again.");
            const isProtected = PROTECTED_PREFIXES.some(
              (prefix) =>
                pathname === prefix || pathname.startsWith(`${prefix}/`)
            );
            if (isProtected) {
              router.replace(
                `/login?next=${encodeURIComponent(pathname)}&reason=session_expired`
              );
            }
          }
          return;
        }

        const hydrated = await hydrateSupabaseUser(session.user);
        if (active) {
          hadSessionRef.current = true;
          setUser(hydrated);
          setLoading(false);
        }
      });

      return () => {
        active = false;
        subscription.unsubscribe();
      };
    }

    // Offline local store mode (only when Supabase is NOT configured)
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
  }, [hydrateSupabaseUser, pathname, router]);

  const signInDemo = (name = "Nadia Mansour") => {
    if (isSupabaseBrowserConfigured()) {
      return;
    }
    const demoUser: ReviewerUser = {
      id: "11111111-0000-4000-8000-000000000001",
      name,
      email: "nadia.mansour@nexus-studio.local",
      role: "reviewer",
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
      const displayName = email.split("@")[0] || "Local Reviewer";
      signInDemo(displayName);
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

    const hydrated = await hydrateSupabaseUser(data.user);
    hadSessionRef.current = true;
    setUser(hydrated);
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
    const redirectTo = `${window.location.origin}/login?next=${encodeURIComponent(safeNext)}`;

    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: redirectTo,
      },
    });
    if (error) {
      return { error: error.message };
    }
    return {};
  };

  const signOut = async () => {
    explicitSignOutRef.current = true;
    const supabase = getSupabaseBrowserClient();
    if (supabase && isSupabaseBrowserConfigured()) {
      await supabase.auth.signOut();
    }
    window.localStorage.removeItem(DEMO_USER_KEY);
    hadSessionRef.current = false;
    setUser(null);
    router.refresh();
  };

  const isAuthorizedReviewer =
    user !== null && (user.role === "admin" || user.role === "reviewer");

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthorizedReviewer,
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
