import type { Metadata } from "next";

import {
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  IBM_Plex_Sans_Arabic,
} from "next/font/google";

import "./globals.css";
import "./stadium-theme.css";
import "./nexus-layout.css";
import "./nexus-dashboard.css";
import "./nexus-effects.css";
import "./nexus-interactive.css";
import "./nexus-tactical.css";
import "./nexus-launch.css";
import "./nexus-cleanup.css";
import "./nexus-dashboard-final.css";
import "./nexus-ocean-theme.css";
import "./nexus-navigation.css";
import "./nexus-background.css";
import "./nexus-topbar.css";
import "./nexus-matches.css";
import "./nexus-final-polish.css";

import { Providers } from "@/components/providers";
import { PortalShell } from "@/components/layout/portal-shell";

import {
  StadiumEffects,
} from "@/components/effects/stadium-effects";

import {
  MatchdayLaunchEffects,
} from "@/components/effects/matchday-launch-effects";


const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-mono",
  display: "swap",
});


export const metadata: Metadata = {
  title: "Nexus Studio | Football Matchday Command Center",

  description:
    "AI-powered football matchday content studio with bilingual content generation, sponsor compliance, verified API-Football statistics, and mandatory portal human approval.",
};


export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${plexSans.variable} ${plexArabic.variable} ${plexMono.variable}`}
    >

      <body className="min-h-screen bg-[var(--canvas)] text-[var(--text)] antialiased">

        <Providers>

          <PortalShell>
            {children}
          </PortalShell>

          <StadiumEffects />

          <MatchdayLaunchEffects />

        </Providers>

      </body>

    </html>
  );
}
