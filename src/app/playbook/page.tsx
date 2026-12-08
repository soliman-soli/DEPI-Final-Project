"use client";

import "./playbook-studio.css";

import React, { useCallback, useEffect, useState } from "react";
import { BookOpen, Database, FileText, FileUp, Plus, Search, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n/context";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/client";
import { emitStudioRefresh } from "@/hooks/use-realtime-feed";
import {
  addClientDemoChunks,
  deleteClientDemoSponsor,
  getClientDemoStore,
  searchClientDemoChunks,
  upsertClientDemoSponsor,
} from "@/lib/data/demo-persistence";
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
import { ErrorState } from "@/components/studio/error-state";
import { KpiCard } from "@/components/studio/kpi-card";
import { PageHeader } from "@/components/studio/page-header";
import { ExecutionTrace } from "@/components/studio/execution-trace";
import { WarmTooltip } from "@/components/react-bits/warm-tooltip";
import type { PlaybookChunkRecord, SponsorRecord } from "@/lib/supabase/types";
import type { ExecutionTraceStep } from "@/lib/trace/types";

function createSamplePlaybookFile(): File {
  const bodyText =
    "%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n";
  return new File([bodyText], "matchday-sponsor-playbook.pdf", {
    type: "application/pdf",
  });
}

export default function PlaybookPage() {
  const { t, lang } = useI18n();
  const tr = (en: string, ar: string) => lang === "ar" ? ar : en;
  const [sponsors, setSponsors] = useState<SponsorRecord[]>([]);
  const [chunks, setChunks] = useState<PlaybookChunkRecord[]>([]);
  const [totalChunks, setTotalChunks] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [targetSponsorId, setTargetSponsorId] = useState<string>("none");
  const [ingesting, setIngesting] = useState(false);
  const [ingestTrace, setIngestTrace] = useState<{
    mode: "live" | "fallback";
    steps: ExecutionTraceStep[];
  } | null>(null);

  const [sponsorName, setSponsorName] = useState("");
  const [requiredTags, setRequiredTags] = useState("");
  const [requiredDisclaimers, setRequiredDisclaimers] = useState("");
  const [bannedBrands, setBannedBrands] = useState("");
  const [toneNotes, setToneNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setErrorMsg(null);
    try {
      if (!isSupabaseBrowserConfigured()) {
        const store = getClientDemoStore();
        setSponsors(store.sponsors);
        const searchRes = searchClientDemoChunks("");
        setChunks(searchRes.items);
        setTotalChunks(searchRes.totalChunks);
        return;
      }
      const [sRes, cRes] = await Promise.all([
        fetch("/api/sponsors", { cache: "no-store" }),
        fetch("/api/playbook/search", { cache: "no-store" }),
      ]);
      if (!sRes.ok || !cRes.ok) throw new Error("Failed to load playbook and sponsors");
      const sJson = await sRes.json();
      const cJson = await cRes.json();
      setSponsors(sJson.items ?? []);
      setChunks(cJson.items ?? []);
      setTotalChunks(cJson.totalChunks ?? 0);
    } catch {
      setErrorMsg("Failed to load playbook and sponsors");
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
      if (!isSupabaseBrowserConfigured()) {
        const res = searchClientDemoChunks(searchQuery);
        setChunks(res.items);
        setTotalChunks(res.totalChunks);
        return;
      }
      const res = await fetch(
        `/api/playbook/search?q=${encodeURIComponent(searchQuery)}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error("Search failed");
      const json = await res.json();
      setChunks(json.items ?? []);
      setTotalChunks(json.totalChunks ?? 0);
    } catch {
      toast.error("Search failed");
    } finally {
      setSearching(false);
    }
  };

  const ingestFile = async (fileToUpload: File) => {
    if (!fileToUpload.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Only .pdf files are supported");
      return;
    }
    if (fileToUpload.size > 10 * 1024 * 1024) {
      toast.error("File exceeds 10 MB limit");
      return;
    }

    setIngesting(true);
    setIngestTrace(null);

    try {
      const fd = new FormData();
      fd.append("file", fileToUpload);
      fd.append("sponsor_id", targetSponsorId);

      const res = await fetch("/api/n8n/playbook-ingest", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        mode?: "live" | "fallback";
        chunks_added?: number;
        chunks?: PlaybookChunkRecord[];
        steps?: ExecutionTraceStep[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || "Ingestion failed");

      if (!isSupabaseBrowserConfigured() && json.chunks) {
        addClientDemoChunks(json.chunks, fileToUpload.name);
      }

      if (Array.isArray(json.steps)) {
        setIngestTrace({
          mode: json.mode === "live" ? "live" : "fallback",
          steps: json.steps,
        });
      }

      toast.success(`Ingested ${json.chunks_added ?? 0} chunks from ${fileToUpload.name}`);
      setSelectedFile(null);
      emitStudioRefresh("playbook_ingested");
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setIngesting(false);
    }
  };

  const handleIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Select a PDF file first");
      return;
    }
    await ingestFile(selectedFile);
  };

  const handleUseSamplePlaybook = async () => {
    const sample = createSamplePlaybookFile();
    setSelectedFile(sample);
    await ingestFile(sample);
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
      const json = (await res.json()) as { sponsor?: SponsorRecord; error?: string };
      if (!res.ok) throw new Error(json.error || "Failed to save sponsor");

      if (!isSupabaseBrowserConfigured() && json.sponsor) {
        upsertClientDemoSponsor(json.sponsor);
      }

      toast.success("Sponsor saved");
      setSponsorName("");
      setRequiredTags("");
      setRequiredDisclaimers("");
      setBannedBrands("");
      setToneNotes("");
      emitStudioRefresh("sponsor_saved");
      await loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save sponsor");
    }
  };

  const handleDeleteSponsor = async (id: string) => {
    if (!window.confirm(tr("Remove this sponsor and its rules?", "حذف الراعي وقواعده؟"))) return;
    try {
      const response = await fetch(`/api/sponsors?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("Failed to remove sponsor");
      if (!isSupabaseBrowserConfigured()) {
        deleteClientDemoSponsor(id);
      }
      toast.success("Sponsor removed");
      emitStudioRefresh("sponsor_deleted");
      await loadAll();
    } catch {
      toast.error("Failed to remove sponsor");
    }
  };

  return (
    <div className="npb-page space-y-6" dir={lang === "ar" ? "rtl" : "ltr"}>
      <section
        className="npb-hero"

        onPointerMove={(event) => {

          const hero = event.currentTarget;
          const rect = hero.getBoundingClientRect();

          hero.style.setProperty(
            "--npb-x",
            `${event.clientX - rect.left}px`
          );

          hero.style.setProperty(
            "--npb-y",
            `${event.clientY - rect.top}px`
          );

        }}

      >

        <div
          className="npb-hero-grid"
          aria-hidden="true"
        />

        <div className="npb-hero-copy">

          <span className="npb-eyebrow">

            <BookOpen size={15} />

            NEXUS KNOWLEDGE ENGINE

          </span>

          <h1>

            {lang === "ar"
              ? "ذكاء"
              : "Sponsor"}

            {" "}

            <span>

              {lang === "ar"
                ? "الرعاة"
                : "Intelligence"}

            </span>

          </h1>

          <p>

            {lang === "ar"
              ? "إدارة مستندات الرعاة والبحث في قواعد الامتثال."
              : "Manage sponsor documents, retrieve relevant evidence and support compliant matchday content."}

          </p>

          <div className="npb-hero-tags">

            <span>

              <Database size={13} />

              Knowledge Base

            </span>

            <span>

              <ShieldCheck size={13} />

              Sponsor Compliance

            </span>

          </div>

        </div>


        <div
          className="npb-knowledge-visual"
          aria-hidden="true"
        >

          <div className="npb-visual-glow" />

          <div className="npb-visual-ring ring-one" />

          <div className="npb-visual-ring ring-two" />

          <div className="npb-book-core">

            <BookOpen size={48} />

          </div>

          <div className="npb-satellite satellite-one">

            <FileText size={19} />

          </div>

          <div className="npb-satellite satellite-two">

            <Database size={19} />

          </div>

          <div className="npb-satellite satellite-three">

            <Search size={19} />

          </div>

          <div className="npb-satellite satellite-four">

            <ShieldCheck size={19} />

          </div>

        </div>

      </section>


      {/* Conceptual RAG architecture.
          This is not a live execution trace. */}

      <section className="npb-pipeline">

        <div className="npb-pipeline-header">

          <div>

            <span className="npb-eyebrow">

              RETRIEVAL AUGMENTED GENERATION

            </span>

            <h2>

              {lang === "ar"
                ? "مسار المعرفة"
                : "Knowledge Pipeline"}

            </h2>

          </div>

          <span className="npb-pipeline-label">

            {lang === "ar"
              ? "نظرة على البنية"
              : "Architecture overview"}

          </span>

        </div>


        <div className="npb-pipeline-grid">

          {[
            {
              icon: FileUp,
              title: "Document ingestion",
              ar: "رفع المستندات",
              description: "PDF playbooks",
              tone: "cyan",
            },

            {
              icon: Database,
              title: "Knowledge indexing",
              ar: "فهرسة المعرفة",
              description: "Chunks & embeddings",
              tone: "violet",
            },

            {
              icon: Search,
              title: "Semantic retrieval",
              ar: "البحث الدلالي",
              description: "Relevant knowledge",
              tone: "blue",
            },

            {
              icon: ShieldCheck,
              title: "Source evidence",
              ar: "أدلة المصادر",
              description: "Compliance context",
              tone: "green",
            },

          ].map((step, index) => {

            const Icon = step.icon;

            return (

              <div
                key={step.title}
                className="npb-pipeline-step"
                data-tone={step.tone}
                style={{
                  animationDelay: `${index * 100}ms`,
                }}
              >

                <span className="npb-step-number">

                  0{index + 1}

                </span>

                <div className="npb-step-icon">

                  <Icon size={23} />

                </div>

                <strong>

                  {lang === "ar"
                    ? step.ar
                    : step.title}

                </strong>

                <small>

                  {step.description}

                </small>

              </div>

            );

          })}

        </div>

      </section>


      <PageHeader
        title={t.playbook.title}
        subtitle={t.playbook.subtitle}
      />

      {errorMsg ? (
        <ErrorState
          message={errorMsg}
          onRetry={() => void loadAll()}
          retryLabel={t.common.retry}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <KpiCard
          label={t.playbook.chunksIndexed}
          value={totalChunks}
          icon={
            <WarmTooltip content="Rules split from PDFs and indexed in pgvector so the Compliance Editor can retrieve relevant sponsor clauses.">
              <Database className="h-4 w-4 cursor-help text-[var(--text-3)]" />
            </WarmTooltip>
          }
          caption="pgvector HNSW retrieval index"
        />
        <KpiCard
          label={t.playbook.sponsorsTitle}
          value={sponsors.length}
          icon={<ShieldCheck className="h-4 w-4" />}
          caption="Active sponsor tag and banned-rival rules"
        />
      </div>

      {/* 2. Upload PDF + Search Indexed Rules */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="npb-card">
          <CardHeader className="npb-card-header flex flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>{t.playbook.uploadTitle}</CardTitle>
              <CardDescription>{t.playbook.uploadHint}</CardDescription>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={ingesting}
              onClick={() => void handleUseSamplePlaybook()}
            >
              <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{t.playbook.useSampleBtn}</span>
            </Button>
          </CardHeader>
          <CardContent className="npb-card-content space-y-4">
            <form onSubmit={handleIngest} className="space-y-3.5">
              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-2)]">
                  {t.playbook.selectSponsor}
                </label>
                <select
                  value={targetSponsorId}
                  onChange={(e) => setTargetSponsorId(e.target.value)}
                  disabled={ingesting}
                  className="flex h-9 w-full rounded-[6px] border border-[var(--border-strong)] bg-[var(--panel)] px-3 text-[13px] text-[var(--text)]"
                >
                  <option value="none">General playbook</option>
                  {sponsors.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--elevated)] px-4 py-6 text-center transition-colors hover:bg-[var(--hover)]">
                <span className="flex h-10 w-10 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--accent)]">
                  <FileUp size={20} />
                </span>
                <span className="text-[13px] text-[var(--text-2)]">
                  {selectedFile
                    ? `${selectedFile.name} (${Math.max(1, Math.round(selectedFile.size / 1024))} KB)`
                    : "Choose a .pdf file"}
                </span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={ingesting}
                  className="sr-only"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                />
              </label>

              {ingesting ? (
                <div role="status" className="rounded-md border border-[var(--border)] bg-[var(--elevated)] px-3 py-2 text-xs text-[var(--text-2)]">
                  {tr("Processing PDF — awaiting response", "جاري معالجة الملف — في انتظار النتيجة")}
                </div>
              ) : null}

              <Button type="submit" disabled={ingesting || !selectedFile} className="w-full">
                {ingesting ? t.common.loading : t.playbook.ingestBtn}
              </Button>
            </form>

            {ingestTrace ? (
              <ExecutionTrace
                title={t.trace.title}
                steps={ingestTrace.steps}
                mode={ingestTrace.mode}
                labels={{
                  liveBadge: t.trace.liveBadge,
                  demoBadge: t.trace.demoBadge,
                  evidence: t.trace.evidence,
                  statusMap: t.trace.statuses,
                }}
              />
            ) : null}
          </CardContent>
        </Card>

        <Card className="npb-card">
          <CardHeader className="npb-card-header">
            <CardTitle>{t.playbook.searchTitle}</CardTitle>
          </CardHeader>
          <CardContent className="npb-card-content space-y-4">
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
              <div className="max-h-[420px] space-y-3 overflow-y-auto">
                {chunks.map((chunk) => (
                  <div
                    key={chunk.id}
                    className="space-y-2 rounded-md border border-[var(--border)] bg-[var(--elevated)] p-3"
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

      {/* 3. Sponsors Rules Directory + Add Sponsor */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="npb-card overflow-hidden lg:col-span-2">
          <CardHeader className="npb-card-header">
            <CardTitle>{t.playbook.sponsorsTitle}</CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t.playbook.sponsorName}</TableHead>
                <TableHead>Tags</TableHead>
                <TableHead>Banned brands</TableHead>
                <TableHead>{t.playbook.requiredDisclaimers}</TableHead>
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
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {s.required_disclaimers.map((text, index) => <Badge key={index} variant="outline">{text}</Badge>)}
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

        <Card className="npb-card">
          <CardHeader className="npb-card-header">
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-[var(--accent)]" />
              <span>{t.playbook.addSponsor}</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="npb-card-content">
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
