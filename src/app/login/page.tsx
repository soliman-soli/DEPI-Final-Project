"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth/context";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/approvals";
  }
  return raw;
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang } = useI18n();
  const { user, loading, signInWithEmail, signInWithMagicLink, signInDemo, signOut } =
    useAuth();

  const arabic = lang === "ar";
  const tr = (enText: string, arText: string) => (arabic ? arText : enText);

  const nextPath = sanitizeNextPath(searchParams.get("next"));
  const reason = searchParams.get("reason");
  const isLive = isSupabaseBrowserConfigured();

  const [mode, setMode] = useState<"password" | "magic">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [magicSent, setMagicSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user && reason !== "switch") {
      // Allow immediate continuation via button; auto-redirect if ?next was passed cleanly
      if (searchParams.get("next")) {
        router.replace(nextPath);
      }
    }
  }, [loading, user, reason, nextPath, router, searchParams]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg(
        tr("Email and password are required.", "البريد الإلكتروني وكلمة المرور مطلوبان.")
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await signInWithEmail(email, password);
      if (res.error) {
        setErrorMsg(res.error);
        return;
      }
      toast.success(tr("Signed in successfully", "تم تسجيل الدخول بنجاح"));
      router.replace(nextPath);
    } finally {
      setSubmitting(false);
    }
  };

  const handleMagicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!email.trim()) {
      setErrorMsg(tr("Email is required.", "البريد الإلكتروني مطلوب."));
      return;
    }
    setSubmitting(true);
    try {
      const res = await signInWithMagicLink(email, nextPath);
      if (res.error) {
        setErrorMsg(res.error);
        return;
      }
      setMagicSent(true);
      toast.success(
        tr(
          "Magic link sent. Check your inbox.",
          "تم إرسال رابط الدخول. تحقق من بريدك الإلكتروني."
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir={arabic ? "rtl" : "ltr"}
      className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center py-10"
    >
      <Card className="border-[var(--border-strong)] bg-[var(--panel)] shadow-2xl">
        <CardHeader className="space-y-2 border-b border-[var(--border)]">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
              <ShieldCheck className="h-4 w-4" />
              <span>Nexus Studio Auth</span>
            </div>
            <Badge variant="outline">
              {isLive
                ? tr("Supabase Auth", "مصادقة Supabase")
                : tr("Local Store Mode", "الوضع المحلي")}
            </Badge>
          </div>
          <CardTitle className="text-xl">
            {tr("Reviewer & Admin Sign In", "تسجيل دخول المراجع أو المشرف")}
          </CardTitle>
          <p className="text-xs leading-relaxed text-[var(--text-2)]">
            {tr(
              "Sign in with your verified Nexus Studio account to review moments, request n8n revisions, or manage match pipelines.",
              "سجّل الدخول بحسابك الموثق في Nexus Studio لمراجعة اللحظات وطلب التعديلات وإدارة المباريات."
            )}
          </p>
        </CardHeader>

        <CardContent className="space-y-5 pt-6">
          {reason === "session_expired" && (
            <div className="flex items-start gap-2.5 rounded-md border border-[var(--warning)]/50 bg-[var(--warning)]/10 p-3 text-xs text-[var(--warning)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {tr(
                  "Your session expired or was signed out. Please sign in again to continue.",
                  "انتهت صلاحية جلستك. يرجى تسجيل الدخول مرة أخرى للمتابعة."
                )}
              </span>
            </div>
          )}

          {user ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text)]">
                    {user.name}
                  </span>
                  <Badge variant="primary">{user.role}</Badge>
                </div>
                <div className="mt-1 text-[var(--text-2)]">{user.email}</div>
                {user.role === "viewer" && (
                  <p className="mt-2 text-[11px] text-[var(--warning)]">
                    {tr(
                      "Your account currently has the read-only 'viewer' role. Ask an admin to promote your profile to 'reviewer' or 'admin' to approve packages.",
                      "حسابك حالياً بصلاحية المشاهدة فقط (viewer). اطلب من المشرف ترقية صلاحيتك للاعتماد."
                    )}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <Link href={nextPath} className="flex-1">
                  <Button className="w-full">
                    <span>{tr("Continue", "متابعة")}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  onClick={() => void signOut()}
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                  <span>{tr("Sign out", "خروج")}</span>
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 rounded-md border border-[var(--border)] bg-[var(--canvas)] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("password");
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    mode === "password"
                      ? "bg-[var(--elevated)] text-[var(--text)] shadow-sm"
                      : "text-[var(--text-2)] hover:text-[var(--text)]"
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>{tr("Password", "كلمة المرور")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("magic");
                    setErrorMsg(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    mode === "magic"
                      ? "bg-[var(--elevated)] text-[var(--text)] shadow-sm"
                      : "text-[var(--text-2)] hover:text-[var(--text)]"
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>{tr("Magic Link", "رابط سريع")}</span>
                </button>
              </div>

              {errorMsg && (
                <div className="rounded-md border border-[var(--danger)]/50 bg-[var(--danger)]/10 p-3 text-xs text-[var(--danger-text)]">
                  {errorMsg}
                </div>
              )}

              {magicSent && mode === "magic" && (
                <div className="flex items-start gap-2 rounded-md border border-[var(--success)]/50 bg-[var(--success)]/10 p-3 text-xs text-[var(--success-text)]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {tr(
                      "Check your email inbox and open the verification link on this device.",
                      "تحقق من بريدك الإلكتروني وافتح رابط التحقق."
                    )}
                  </span>
                </div>
              )}

              {mode === "password" ? (
                <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-email"
                      className="text-xs font-medium text-[var(--text-2)]"
                    >
                      {tr("Email", "البريد الإلكتروني")}
                    </label>
                    <Input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      placeholder="reviewer@club-studio.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-password"
                      className="text-xs font-medium text-[var(--text-2)]"
                    >
                      {tr("Password", "كلمة المرور")}
                    </label>
                    <Input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={submitting}
                  >
                    {submitting
                      ? tr("Signing in...", "جاري تسجيل الدخول...")
                      : tr("Sign in", "تسجيل الدخول")}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleMagicSubmit} className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="magic-email"
                      className="text-xs font-medium text-[var(--text-2)]"
                    >
                      {tr("Work Email", "البريد الإلكتروني")}
                    </label>
                    <Input
                      id="magic-email"
                      type="email"
                      autoComplete="email"
                      placeholder="reviewer@club-studio.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={submitting || !isLive}
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>
                      {submitting
                        ? tr("Sending link...", "جاري الإرسال...")
                        : tr("Send Magic Link", "إرسال رابط الدخول")}
                    </span>
                  </Button>
                </form>
              )}

              {!isLive && (
                <div className="border-t border-[var(--border)] pt-4">
                  <p className="mb-2 text-[11px] text-[var(--text-3)]">
                    {tr(
                      "Supabase environment variables are not configured. Local offline reviewer mode is available.",
                      "متغيرات Supabase غير مهيأة. وضع المراجع المحلي متاح للتجربة."
                    )}
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    onClick={() => {
                      signInDemo();
                      router.replace(nextPath);
                    }}
                  >
                    {tr("Continue with Local Reviewer", "المتابعة كمراجع محلي")}
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md py-16">
          <div className="h-80 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--panel)]" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
