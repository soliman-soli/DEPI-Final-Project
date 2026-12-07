"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { Command } from "cmdk";
import {
  Activity,
  BookOpen,
  CheckSquare,
  FileBarChart2,
  GitBranch,
  Home,
  Languages,
  MessageSquare,
  Moon,
  Play,
  RotateCcw,
  ScrollText,
  Search,
  Share2,
  ShieldCheck,
  Sun,
  Swords,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function CommandPalette({
  open,
  onOpenChange,
  onRunDemo,
  onResetDemo,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRunDemo: () => void;
  onResetDemo: () => void;
}) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { t, toggleLang } = useI18n();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onOpenChange]);

  const navigate = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };

  const navActions = [
    { href: "/", label: t.nav.landing, icon: Home },
    { href: "/dashboard", label: t.nav.dashboard, icon: Activity },
    { href: "/approvals", label: t.nav.approvals, icon: CheckSquare },
    { href: "/chat", label: t.nav.chat, icon: MessageSquare },
    { href: "/social", label: t.nav.social, icon: Share2 },
    { href: "/run-demo", label: t.nav.runDemo, icon: Play },
    { href: "/matches", label: t.nav.matches, icon: Swords },
    { href: "/guardrails", label: t.nav.guardrails, icon: ShieldCheck },
    { href: "/playbook", label: t.nav.playbook, icon: BookOpen },
    { href: "/reports", label: t.nav.reports, icon: FileBarChart2 },
    { href: "/audit", label: t.nav.audit, icon: ScrollText },
    { href: "/architecture", label: t.nav.architecture, icon: GitBranch },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="nxf-command-dialog max-w-lg overflow-hidden p-0">
        <DialogTitle className="sr-only">{t.common.searchOrJump}</DialogTitle>
        <Command className="nxf-command bg-[var(--panel)] text-[var(--text)]">
          <div className="flex items-center border-b border-[var(--border)] px-3">
            <Search className="me-2 h-4 w-4 text-[var(--text-3)]" />
            <Command.Input
              placeholder={t.common.searchOrJump}
              className="h-11 w-full bg-transparent text-[13px] text-[var(--text)] placeholder:text-[var(--text-3)] focus:outline-none"
            />
          </div>

          <Command.List className="nxf-command-list overflow-y-auto p-2">
            <Command.Empty className="py-6 text-center text-[13px] text-[var(--text-3)]">
              {t.common.empty}
            </Command.Empty>

            <Command.Group
              heading={t.nav.groups.workspace}
              className="px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-[var(--text-3)]"
            >
              {navActions.map((item) => {
                const Icon = item.icon;
                return (
                  <Command.Item
                    key={item.href}
                    value={`${item.label} ${item.href}`}
                    onSelect={() => navigate(item.href)}
                    className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium text-[var(--text-2)] aria-selected:bg-[var(--hover)] aria-selected:text-[var(--text)]"
                  >
                    <Icon className="h-4 w-4 text-[var(--text-3)]" />
                    <span>{item.label}</span>
                  </Command.Item>
                );
              })}
            </Command.Group>

            <Command.Separator className="my-1.5 h-px bg-[var(--border)]" />

            <Command.Group
              heading={t.common.actions}
              className="px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-[var(--text-3)]"
            >
              <Command.Item
                value={`Run demo match ${t.common.runDemoMatch}`}
                onSelect={() => {
                  onOpenChange(false);
                  onRunDemo();
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium text-[var(--text-2)] aria-selected:bg-[var(--hover)] aria-selected:text-[var(--text)]"
              >
                <Play className="h-4 w-4 text-[var(--primary)]" />
                <span>{t.common.runDemoMatch}</span>
              </Command.Item>

              <Command.Item
                value={`Reset demo data seed ${t.common.resetDemoData}`}
                onSelect={() => {
                  if (!window.confirm("Reset demo data? This removes local demo changes.")) return;
                  onOpenChange(false);
                  onResetDemo();
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium text-[var(--text-2)] aria-selected:bg-[var(--hover)] aria-selected:text-[var(--text)]"
              >
                <RotateCcw className="h-4 w-4 text-[var(--text-3)]" />
                <span>{t.common.resetDemoData}</span>
              </Command.Item>

              <Command.Item
                value="Toggle theme dark light"
                onSelect={() => {
                  setTheme(theme === "dark" ? "light" : "dark");
                  onOpenChange(false);
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium text-[var(--text-2)] aria-selected:bg-[var(--hover)] aria-selected:text-[var(--text)]"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-[var(--warning)]" />
                ) : (
                  <Moon className="h-4 w-4 text-[var(--primary)]" />
                )}
                <span>
                  {theme === "dark" ? t.common.themeLight : t.common.themeDark}
                </span>
              </Command.Item>

              <Command.Item
                value="Switch language English Arabic RTL"
                onSelect={() => {
                  toggleLang();
                  onOpenChange(false);
                }}
                className="flex cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13px] font-medium text-[var(--text-2)] aria-selected:bg-[var(--hover)] aria-selected:text-[var(--text)]"
              >
                <Languages className="h-4 w-4 text-[var(--accent)]" />
                <span>EN / AR</span>
              </Command.Item>
            </Command.Group>
          </Command.List>
          <div className="nxf-command-footer"><span><kbd>↑</kbd> <kbd>↓</kbd> Navigate</span><span><kbd>Enter</kbd> Select</span><span><kbd>Esc</kbd> Close</span></div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
