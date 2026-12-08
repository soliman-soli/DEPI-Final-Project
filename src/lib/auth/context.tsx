"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  getSupabaseBrowserClient,
  isSupabaseBrowserConfigured,
} from "@/lib/supabase/client";

export interface ReviewerUser {
  id: string;
  name: string;
  email: string;
  role: "reviewer" | "admin";
  mode: "supabase" | "demo";
}

interface AuthContextValue {
  user: ReviewerUser | null;
  loading: boolean;
  signInDemo: (name?: string) => void;
  signInWithEmail: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const DEMO_USER_KEY = "matchday-studio-demo-reviewer";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<ReviewerUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const init = async () => {
      const supabase = getSupabaseBrowserClient();
      if (supabase && isSupabaseBrowserConfigured()) {
        try {
          const { data } = await supabase.auth.getUser();
          if (active && data.user) {
            const metaName =
              (data.user.user_metadata?.full_name as string | undefined) ||
              data.user.email?.split("@")[0] ||
              "Studio Reviewer";
            setUser({
              id: data.user.id,
              name: metaName,
              email: data.user.email ?? "",
              role: "reviewer",
              mode: "supabase",
            });
            setLoading(false);
            return;
          }
        } catch {
          // Live authentication failed.
        }

        if (active) {
          setUser(null);
          setLoading(false);
        }

        return;
      }

      const raw = window.localStorage.getItem(DEMO_USER_KEY);
      if (active && raw) {
        try {
          setUser(JSON.parse(raw) as ReviewerUser);
        } catch {
          window.localStorage.removeItem(DEMO_USER_KEY);
        }
      }
      if (active) setLoading(false);
    };

    init();
    return () => {
      active = false;
    };
  }, []);

  const signInDemo = (name = "Nadia Mansour") => {

    if (isSupabaseBrowserConfigured()) {
      return;
    }
    const demoUser: ReviewerUser = {
      id: "11111111-0000-4000-8000-000000000001",
      name,
      email: "nadia.mansour@matchday-studio.gg",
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
      const displayName = email.split("@")[0] || "Studio Reviewer";
      signInDemo(displayName);
      return {};
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.user) {
      return { error: error?.message ?? "Authentication failed" };
    }
    window.localStorage.removeItem(DEMO_USER_KEY);

    setUser({
      id: data.user.id,
      name:
        (data.user.user_metadata?.full_name as string | undefined) ||
        email.split("@")[0],
      email: data.user.email ?? email,
      role: "reviewer",
      mode: "supabase",
    });
    return {};
  };

  const signOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase && isSupabaseBrowserConfigured()) {
      await supabase.auth.signOut();
    }
    window.localStorage.removeItem(DEMO_USER_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, signInDemo, signInWithEmail, signOut }}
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
