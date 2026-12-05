# Match-Day Studio Portal

**Esports Match-Day Content & Sponsor Compliance Studio** — a production-quality Next.js 15 + Supabase + n8n web portal that operates and showcases an n8n multi-agent media pipeline.

---

## Core Capabilities & Ethics Guardrails

1. **Zero Auto-Publishing (Guardrail 1):** PostgreSQL triggers (`trg_guardrail1_publish_log` and `trg_guardrail1_content_packages`) block publishing unless a human `approvals` row exists with `decision = 'approved'` and a non-null `reviewer_name`.
2. **Fact & Stat Grounding (Guardrail 2):** Every score, KDA, gold diff, and sponsor claim maps to a verified JSON `source_path` in `matches.payload`.
3. **IP & AI Disclosure Compliance (Guardrail 3):** Unlicensed third-party assets are blocked in designer briefs, and AI-assisted artwork is explicitly labeled.
4. **Bilingual EN + Egyptian Arabic (`ar-eg`) with Full RTL:** Theme toggle (dark/light emerald tokens) + EN/AR language toggle (`dir="rtl"`, logical Tailwind CSS utilities).
5. **Always Demoable:** Works out of the box with a mutable seeded Demo Store when Supabase or n8n env vars are unconfigured, and seamlessly switches to live Supabase + n8n when configured.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, strict TypeScript), Tailwind CSS v4, shadcn/ui primitives
- **Interactive UI:** React Bits components (`Aurora`, `BlurText`, `ShinyText`, `SpotlightCard`, `CountUp`, `MagicBento`, `AnimatedList`, `Dock`, `DecryptedText`, `StepperFlow`), Framer Motion, Recharts, Lucide Icons
- **Database & Realtime:** Supabase (PostgreSQL, `pgvector` HNSW, Auth, Storage buckets `playbooks` & `reports`, Realtime publication)
- **Automation Backend:** n8n workflows `WF1`–`WF7` via server-side Route Handlers (`/api/n8n/*`)

---

## Setup & Local Development

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

| Variable | Scope | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Supabase service role key for server routes & seeding |
| `N8N_INTAKE_WEBHOOK_URL` | Server-only | n8n WF1 Match Intake webhook URL |
| `N8N_PLAYBOOK_INGEST_URL` | Server-only | n8n WF6 Playbook PDF ingestion webhook URL |
| `N8N_GUARDRAIL_TEST_URL` | Server-only | n8n Guardrail Test Lab webhook URL |
| `N8N_SHARED_SECRET` | Server-only | Sent as `x-portal-secret` header to n8n |

> If Supabase or n8n variables are left as placeholders, the portal automatically runs in **Demo Store Mode** so every page, approval workflow, playbook search, guardrail test, and **Run Demo Match** flow works immediately.

### 3. Apply Supabase Migration & Seed Data
Run the SQL migration in your Supabase SQL editor or via Supabase CLI:
- Migration: [`supabase/migrations/20260101000000_match_day_studio.sql`](./supabase/migrations/20260101000000_match_day_studio.sql)
- SQL Seed: [`supabase/seed.sql`](./supabase/seed.sql)

Or run the TypeScript seed script once `.env.local` has your Supabase credentials:
```bash
npm run seed
```

### 4. Connect n8n Workflows
See [`docs/n8n-contract.md`](./docs/n8n-contract.md) for exact JSON request/response payloads, headers (`x-portal-secret`), and the `WF1`–`WF7` Supabase table contracts.

### 5. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Verification Scripts

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Pages Implemented

| Route | Purpose |
|---|---|
| `/` | Landing page with Aurora hero, 4-agent pipeline, 3 Guardrail Spotlight Cards, CTAs |
| `/dashboard` | Magic Bento KPIs, Recharts weekly/rejection charts, Realtime `AnimatedList` feed |
| `/matches` | Matches table with status badges |
| `/matches/[id]` | Verified payload JSON, 6-stage `StepperFlow` timeline, generated package card |
| `/packages/[id]` | Platform tabs (`X` / `Instagram` / `LinkedIn`), side-by-side EN \| AR-EG (`RTL`), char counter, compliance report, fact-grounding ledger, designer brief |
| `/approvals` | Human Sign-Off Queue (Approve / Request Changes / Reject with reviewer auth gate) |
| `/playbook` | Sponsor Playbook PDF upload -> Storage + WF6 trigger, similarity search, Sponsor CRUD |
| `/guardrails` | 3-tab Ethics Guardrail Test Lab with `DecryptedText` BLOCKED/PASSED evidence |
| `/reports` | Weekly Sponsor Deliverables Proof PDFs + per-sponsor delivery summary |
| `/audit` | Filterable immutable `audit_log` ledger |
| `/architecture` | Interactive `WF1`–`WF7` diagram with click-to-expand details |
