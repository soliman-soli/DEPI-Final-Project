"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/studio/empty-state";

export default function NotFoundPage() {
  const { t } = useI18n();

  return (
    <div className="mx-auto max-w-md py-16">
      <EmptyState
        icon={<FileQuestion className="h-4 w-4" />}
        message={`${t.notFound.title}. ${t.notFound.subtitle}`}
        action={
          <Button asChild size="sm">
            <Link href="/dashboard">
              <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
              <span>{t.notFound.cta}</span>
            </Link>
          </Button>
        }
      />
    </div>
  );
}
