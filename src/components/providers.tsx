"use client";

import React from "react";
import { ThemeProvider } from "next-themes";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import { I18nProvider } from "@/lib/i18n/context";
import { AuthProvider } from "@/lib/auth/context";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
    >
      <I18nProvider>
        <AuthProvider>
          <MotionConfig reducedMotion="user">
            {children}
            <Toaster
              position="bottom-right"
              richColors
              toastOptions={{
                className: "nxf-toast",
                style: {
                  borderRadius: "14px",
                  border: "1px solid var(--border)",
                  background: "var(--panel)",
                  color: "var(--text)",
                },
              }}
            />
          </MotionConfig>
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
