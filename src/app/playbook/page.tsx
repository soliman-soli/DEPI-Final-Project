"use client";

import React, { useCallback, useEffect, useState } from "react";
import { BookOpen, FileUp, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { emitStudioRefresh } from "@/hooks/use-realtime-feed";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/studio/empty-state";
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
      toast.error("Select a PDF file first");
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

      toast.success(`Ingested ${json.chunks_added} chunks`);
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            {t.playbook.title}
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-2)]">
            {t.playbook.subtitle}
          </p>
        </div>
        <Badge variant="success" dotColor="primary" className="font-mono">
          {t.playbook.chunksIndexed}: {totalChunks}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t.playbook.uploadTitle}</CardTitle>
            <CardDescription>{t.playbook.uploadHint}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleIngest} className="space-y-3.5">
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-2)]">
                  {t.playbook.selectSponsor}
                </label>
                <select
                  value={targetSponsorId}
                  onChange={(e) => setTargetSponsorId(e.target.value)}
                  className="flex h-9 w-full rounded-[8px] border border-[var(--border-strong)] bg-[var(--panel)] px-3 text-[13px] text-[var(--text)]"
                >
                  <option value="none">General playbook</option>
                  {sponsors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[8px] border border-dashed border-[var(--border-strong)] bg-[var(--canvas)] px-4 py-6 text-center transition-colors hover:bg-[var(--hover)]">
                <FileUp className="h-4 w-4 text-[var(--text-3)]" />
                <span className="text-[13px] text-[var(--text-2)]">
                  {selectedFile ? selectedFile.name : "Choose a .pdf file"}
                </span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                />
              </label>

              <Button type="submit" disabled={ingesting} className="w-full">
                {ingesting ? t.common.loading : t.playbook.ingestBtn}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.playbook.searchTitle}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSearch} className="flex gap-2">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.playbook.searchPlaceholder}
              />
              <Button type="submit" variant="secondary" disabled={searching}>
                <Search className="h-3.5 w-3.5" />
                <span>{t.playbook.searchBtn}</span>
              </Button>
            </form>

            {chunks.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="h-4 w-4" />}
                message={t.common.empty}
              />
            ) : (
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {chunks.map((chunk) => (
                  <div
                    key={chunk.id}
                    className="space-y-1 rounded-[8px] border border-[var(--border)] bg-[var(--canvas)] p-3"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px] text-[var(--text-3)]">
                      <span>Page {chunk.source_page}</span>
                      {typeof chunk.similarity === "number" ? (
                        <Badge variant="success">
                          {(chunk.similarity * 100).toFixed(0)}%
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-[13px] leading-relaxed text-[var(--text)]">
                      {chunk.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Sponsors Table + Add Sponsor */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <CardHeader>
            <CardTitle>{t.playbook.sponsorsTitle}</CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t.playbook.sponsorName}</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead>Banned brands</TableHead>
                <TableHead className="text-end">{t.common.actions}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sponsors.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <div className="font-medium text-[var(--text)]">{s.name}</div>
                    <div className="max-w-xs truncate text-[11px] text-[var(--text-3)]">
                      {s.tone_notes}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {s.required_tags.map((tag) => (
                        <Badge key={tag} variant="outline">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {s.banned_brands.map((brand) => (
                        <Badge key={brand} variant="danger" dotColor="danger">
                          {brand}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-end">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${s.name}`}
                      onClick={() => void handleDeleteSponsor(s.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[var(--text-3)] hover:text-[var(--danger)]" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-[var(--primary)]" />
              <span>{t.playbook.addSponsor}</span>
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
