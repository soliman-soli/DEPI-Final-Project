"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  FileUp,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { emitStudioRefresh } from "@/hooks/use-realtime-feed";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { PlaybookChunkRecord, SponsorRecord } from "@/lib/supabase/types";

export default function PlaybookPage() {
  const { t } = useI18n();
  const [sponsors, setSponsors] = useState<SponsorRecord[]>([]);
  const [chunks, setChunks] = useState<PlaybookChunkRecord[]>([]);
  const [totalChunks, setTotalChunks] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [targetSponsorId, setTargetSponsorId] = useState<string>("none");
  const [ingesting, setIngesting] = useState(false);

  const [sponsorName, setSponsorName] = useState("");
  const [requiredTags, setRequiredTags] = useState("");
  const [requiredDisclaimers, setRequiredDisclaimers] = useState("");
  const [bannedBrands, setBannedBrands] = useState("");
  const [toneNotes, setToneNotes] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const [sRes, cRes] = await Promise.all([
        fetch("/api/sponsors", { cache: "no-store" }),
        fetch("/api/playbook/search", { cache: "no-store" }),
      ]);
      const sJson = await sRes.json();
      const cJson = await cRes.json();
      setSponsors(sJson.items ?? []);
      setChunks(cJson.items ?? []);
      setTotalChunks(cJson.totalChunks ?? 0);
    } catch {
      toast.error("Failed to load playbook & sponsors");
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearching(true);
    try {
      const res = await fetch(
        `/api/playbook/search?q=${encodeURIComponent(searchQuery)}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      setChunks(json.items ?? []);
      setTotalChunks(json.totalChunks ?? 0);
    } catch {
      toast.error("Search failed");
    } finally {
      setSearching(false);
    }
  };

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please select a PDF file first");
      return;
    }
    setIngesting(true);
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      fd.append("sponsor_id", targetSponsorId);

      const res = await fetch("/api/n8n/playbook-ingest", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Ingestion failed");

      toast.success(
        `Ingested ${json.chunks_added} chunks (${json.mode} mode)`
      );
      setSelectedFile(null);
      emitStudioRefresh("playbook_ingested");
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setIngesting(false);
    }
  };

  const handleAddSponsor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sponsorName.trim()) return;
    try {
      const splitList = (raw: string) =>
        raw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

      const res = await fetch("/api/sponsors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: sponsorName.trim(),
          required_tags: splitList(requiredTags),
          required_disclaimers: splitList(requiredDisclaimers),
          banned_brands: splitList(bannedBrands),
          tone_notes: toneNotes.trim(),
        }),
      });
      if (!res.ok) throw new Error("Failed to save sponsor");
      toast.success("Sponsor saved");
      setSponsorName("");
      setRequiredTags("");
      setRequiredDisclaimers("");
      setBannedBrands("");
      setToneNotes("");
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save sponsor");
    }
  };

  const handleDeleteSponsor = async (id: string) => {
    try {
      await fetch(`/api/sponsors?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      toast.success("Sponsor removed");
      await loadAll();
    } catch {
      toast.error("Failed to remove sponsor");
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl uppercase tracking-tight text-[var(--text)] sm:text-4xl">
            {t.playbook.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {t.playbook.subtitle}
          </p>
        </div>
        <Badge variant="default" className="px-3 py-1.5 font-mono">
          {t.playbook.chunksIndexed}: {totalChunks}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Upload & Trigger WF6 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileUp className="h-5 w-5 text-[var(--primary)]" />
              {t.playbook.uploadTitle}
            </CardTitle>
            <CardDescription>{t.playbook.uploadHint}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleIngest} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[var(--muted)]">
                  {t.playbook.selectSponsor}
                </label>
                <select
                  value={targetSponsorId}
                  onChange={(e) => setTargetSponsorId(e.target.value)}
                  className="flex h-10 w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]"
                >
                  <option value="none">General Studio Playbook</option>
                  {sponsors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) =>
                  setSelectedFile(e.target.files?.[0] ?? null)
                }
              />

              <Button type="submit" disabled={ingesting} className="w-full">
                <FileUp className="h-4 w-4" />
                <span>{ingesting ? t.common.loading : t.playbook.ingestBtn}</span>
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Similarity Search */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="h-5 w-5 text-[var(--accent)]" />
              {t.playbook.searchTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSearch} className="flex gap-2">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.playbook.searchPlaceholder}
              />
              <Button type="submit" disabled={searching}>
                {t.playbook.searchBtn}
              </Button>
            </form>

            <div className="max-h-72 space-y-2.5 overflow-y-auto">
              {chunks.map((chunk) => (
                <div
                  key={chunk.id}
                  className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between font-mono text-[var(--muted)]">
                    <span>Page {chunk.source_page}</span>
                    {typeof chunk.similarity === "number" ? (
                      <Badge variant="default">
                        sim {(chunk.similarity * 100).toFixed(0)}%
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-sm leading-relaxed text-[var(--text)]">
                    {chunk.content}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sponsor Management */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-[var(--primary)]" />
              {t.playbook.sponsorsTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {sponsors.map((s) => (
              <div
                key={s.id}
                className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-[var(--text)]">{s.name}</h3>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${s.name}`}
                    onClick={() => void handleDeleteSponsor(s.id)}
                  >
                    <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {s.required_tags.map((tag) => (
                    <Badge key={tag} variant="default">
                      {tag}
                    </Badge>
                  ))}
                  {s.banned_brands.map((brand) => (
                    <Badge key={brand} variant="danger">
                      ✕ {brand}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-[var(--muted)]">{s.tone_notes}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5 text-[var(--primary)]" />
              {t.playbook.addSponsor}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAddSponsor} className="space-y-3">
              <Input
                value={sponsorName}
                onChange={(e) => setSponsorName(e.target.value)}
                placeholder={t.playbook.sponsorName}
                required
              />
              <Input
                value={requiredTags}
                onChange={(e) => setRequiredTags(e.target.value)}
                placeholder={t.playbook.requiredTags}
              />
              <Input
                value={requiredDisclaimers}
                onChange={(e) => setRequiredDisclaimers(e.target.value)}
                placeholder={t.playbook.requiredDisclaimers}
              />
              <Input
                value={bannedBrands}
                onChange={(e) => setBannedBrands(e.target.value)}
                placeholder={t.playbook.bannedBrands}
              />
              <Textarea
                value={toneNotes}
                onChange={(e) => setToneNotes(e.target.value)}
                placeholder={t.playbook.toneNotes}
              />
              <Button type="submit" className="w-full">
                {t.common.save}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
