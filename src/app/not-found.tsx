"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { StudioMascot } from "@/components/sport/studio-mascot";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  const { t } = useI18n();

  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
      <StudioMascot size={140} mood="alert" />
      <h1 className="font-display mt-4 text-4xl uppercase tracking-tight text-[var(--text)]">
        {t.notFound.title}
      </h1>
      <p className="mt-2 max-w-md text-sm text-[var(--muted)]">
        {t.notFound.subtitle}
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          <span>{t.notFound.cta}</span>
        </Link>
      </Button>
    </div>
  );
}
