# Match-Day Studio Portal & Workspace Wrap-Up + n8n Workflow Blueprint

> **Last updated:** 2026-12-07  
> **Primary Repository:** `d:\Projects2026\n8n-project-show\depi-final-project` (`https://github.com/soliman-soli/DEPI-Final-Project.git`, branch `main`, commit `64eda0b`)  
> **Outer Portfolio Repository:** `d:\Projects2026\n8n-project-show` (branch `main`, commit `6eff0e8`)

---

## 1. Current State of All Projects in This Workspace

This workspace contains **two separate Next.js projects** with distinct Git histories:

### 1.1 Primary Project — Match-Day Studio Portal (`depi-final-project/`)

- **Purpose:** Production control plane for the **Esports Match-Day Content & Sponsor Compliance Studio**. It ingests verified match payloads, drives bilingual social post generation (**English** + **Egyptian Arabic RTL**), runs **Sponsor Playbook RAG** compliance checks, verifies **stat-to-JSON grounding**, enforces **IP/AI-disclosure** checks, and blocks publishing until a named human reviewer approves.
- **Tech Stack:** Next.js `15.5.29` (App Router), React `19`, TypeScript (strict), Tailwind CSS v4, Framer Motion (`framer-motion`), Recharts, `cmdk`, Sonner, Zod, `@supabase/ssr`, `@supabase/supabase-js`, Lucide React, and custom restyled React Bits micro-interaction primitives (`src/components/react-bits/*`).
- **Design System & UX Status:**
  - **Flat Slate-Navy & Muted Amber** palette (`globals.css`) with WCAG AA contrast tokens (`--primary-text`, `--text-3`, `--success-text`, `--danger-text-on-fill`) across Dark default (`#0A1220` / `#0F1A2C` / `#D9A441`) and Light warm-paper (`#F6F4EE` / `#FFFFFF` / `#14233F`).
  - **Zero AI-slop:** No violet/cyan gradients, no glows, no `backdrop-blur` glassmorphism, no card shadows, no decorative loops, and zero per-character Arabic text animations.
  - **Snappy & Open:** Zero-wait page transitions, hairline-divided open review workspace (`/approvals`), instant KPI metrics (`/dashboard` with neutral slate Recharts `LineChart`), and full **English (LTR) + Egyptian Arabic (RTL)** support (`IBM Plex Sans`, `IBM Plex Sans Arabic`, `IBM Plex Mono`).
  - **Interactive Components Wired:**
    - `<ExecutionTrace />` powered by `ThoughtLine`, `StatusMark`, and `CallChip` across **Run Demo Match**, **Approvals**, **Guardrails**, and **Playbook**.
    - `FuseButton` on **Approve** (built-in `10s` `Undo` countdown fuse).
    - `HoldButton` on **Reset demo data** and final **Reject** confirmation (press-and-hold safety gate).
    - `AnimatedList` with `ArrowUp`/`ArrowDown` keyboard selection + `SegmentedControl` status filters + inline EN/AR **Edit / Save / Cancel** with live char limits in **Approvals**.
    - `GlideSelect` sample match picker in **Run Demo Match**, `SpringCheck` onboarding checklist on **Overview**, and `WarmTooltip` plain-language glosses on technical terms (`Sponsor rules`, `Facts grounded`, `publish_log`, `Indexed rule chunks`, `Demo data`).
- **Current Runtime Mode:**
  - **Local Demo Mode (active by default when env vars are unset):** All API routes cleanly fall back to browser-persisted `localStorage` (`src/lib/data/demo-persistence.ts`) + server memory (`src/lib/data/mock-store.ts`), clearly labeled `"Run locally (demo data)"` in `<ExecutionTrace />` and the sidebar status pill.
  - **Verification:** `tsc --noEmit`, `eslint`, and `next build` all pass cleanly (exit code `0`, 24 routes). Full browser E2E passed on Desktop (`1280x800`) and Mobile (`390x844`) across Dark, Light, and Arabic RTL with `0` console errors and `0` horizontal overflow.
  - **Deployment Note:** Code is pushed to `origin/main` (`64eda0b`). To update the live Vercel site and switch out of Demo Mode, trigger a fresh Vercel deployment from `main` and configure the 7 environment variables listed in Section 4.

---

### 1.2 Outer Portfolio Project (`n8n-project-show/`)

- **Stack:** Next.js `16.4.5`, React `19.3.0`, Tailwind CSS v4, Vitest, Playwright.
- **Included Showcase Sub-Projects:**
  1. **HR System (`/projects/hr-system`, `/ask`, `/coach`, `/apply`, `/hr`, `/hr/dashboard`)**
     - Policy Q&A, PDF CV Career Coach, job application portal, and passcode-gated recruiter dashboard backed by n8n webhooks (`N8N_BASE_URL` / `X-API-KEY`), with `USE_MOCKS=true` support and SQL prompts under `n8n/prompts/`.
  2. **Dawaa Pharmacy (`/projects/pharmacy-system`)**
     - WhatsApp ordering, Telegram pharmacist approval, execution log, and Google Sheet viewer. Three ready workflow JSON files already exist in `docs/pharmacy/` (`customer-message.workflow.json`, `pharmacist-decision.workflow.json`, `expire-reservations.workflow.json`).
  3. **Fenjan Café · Order by DM (`/projects/fenjan-cafe`)**
     - Thin-client café order chat with live cart, AI intent badge, open/closed status, 5s order polling, and daily special (`FENJAN_*_URL` or `${N8N_BASE_URL}/fenjan-*`).
  4. **Mozakra · AI Study Coach (`/projects/mozakra`)**
     - Guided study session, adaptive next-question progression, and answer grading (`/api/mozakra/*`).

---

## 2. Complete API Endpoints Reference

### 2.1 Match-Day Studio Portal Endpoints (`depi-final-project/src/app/api/*`)

All n8n calls are proxied **server-side** through Next.js Route Handlers (`src/lib/n8n/client.ts`), which inject the header:
- `Content-Type: application/json`
- `x-portal-secret: process.env.N8N_SHARED_SECRET ?? ""`

| Endpoint | Methods | Purpose & Schema | Live Mode Behavior | Demo Fallback & Trace |
|---|---|---|---|---|
| `/api/dashboard` | `GET` | Returns KPIs (`matchesProcessed`, `avgApprovalMinutes`, `approvedCount`, `rejectedCount`, `complianceCatches`, `rewriteRate`), `postsPerWeek`, `rejectionsByReason`, `liveFeed`. | Queries Supabase PostgreSQL via `studio-repository.ts`. | Computes from `mock-store.ts` (`source: "demo"`). |
| `/api/matches` | `GET` | Lists matches joined with their latest `content_packages` status. | Queries `matches` + `content_packages`. | Reads from server demo store. |
| `/api/matches/[id]` | `GET` | Fetches single match record + hydrated package (`variants`, `compliance`, `claims`, `briefs`, `approvals`, `publishLogs`). | Queries Supabase by `match_id` (`404` if missing). | Reads demo store; polled by UI during live async intake. |
| `/api/packages/[id]` | `GET`, `PATCH` | `GET`: full hydrated package. `PATCH`: inline draft edit `{ variantId, body, editorName }` (Zod validated). | Updates `post_variants` (`body`, `char_count`) and inserts `variant.edited` into `audit_log`. | Updates demo store `variants` + `auditLogs`; client persists in `localStorage`. |
| `/api/approvals` | `GET`, `POST`, `DELETE` | `GET`: full queue hydrated. `POST`: `{ packageId, reviewerId?, reviewerName, decision, comment }` (`comment` >= 3 chars required for `changes_requested` / `rejected`). `DELETE`: `?id=&packageId=&previousStatus=` (10s Undo). | Inserts/deletes `approvals`, updates `content_packages.status`, writes `audit_log`. | Updates demo store; returns `steps: ExecutionTraceStep[]` (`4` steps). |
| `/api/sponsors` | `GET`, `POST`, `DELETE` | CRUD for sponsor rules (`name`, `required_tags[]`, `required_disclaimers[]`, `banned_brands[]`, `tone_notes`). DELETE uses `?id=`. | Reads/writes `public.sponsors`. | Reads/writes demo store + `localStorage`. |
| `/api/playbook/search` | `GET` | Query `?q=&count=6`. Lists all chunks when `q` is empty or runs similarity search when `q` is provided. | Uses Supabase RPC `match_playbook_chunks` / text fallback. | Keyword similarity scoring in demo store + `localStorage`. |
| `/api/audit` | `GET` | Query `?actor=&entity=`. Returns append-only `audit_log` ledger. | Queries `public.audit_log` ordered by `at desc`. | Filters demo store `auditLogs`. |
| `/api/reports` | `GET` | Returns weekly proof PDF metadata (`sponsor_reports` / weekly items) and per-sponsor compliance summary. | Aggregates published/approved deliverables from Supabase. | Computes from demo store `reports` & packages. |
| `/api/demo/reset` | `POST` | Resets server in-memory demo store back to `SEED_*` fixtures. | Always resets server demo memory cleanly. | Returns `{ ok: true }`. |
| `/api/n8n/intake` | `POST` | Validates `{ external_id?, payload }` (`league`, `format`, `teams`, `winner`, `mvp`, `key_stats`, `sponsor`, `verified_source`). | Dispatches `POST` to `N8N_INTAKE_WEBHOOK_URL` (`8s` timeout) with `{ job_id, external_id, payload }` and returns HTTP `202 Accepted`. | Generates bilingual EN/AR-EG package (`in_review`) + `steps: ExecutionTraceStep[]` (`202 Accepted`). |
| `/api/n8n/playbook-ingest` | `POST` | Accepts `multipart/form-data` (`file` PDF + `sponsor_id?`). Checks `%PDF-` magic bytes & `<= 10 MB`. | Uploads PDF to Supabase Storage bucket `playbooks`, then POSTs `{ storage_path, filename, sponsor_id }` to `N8N_PLAYBOOK_INGEST_URL`. | Generates sample indexed chunks + `steps: ExecutionTraceStep[]`. |
| `/api/n8n/guardrail-test` | `POST` | Tests `{ testType: "auto_publish" \| "grounding" \| "ip_disclosure", packageId?, claimText?, assetLicense?, aiAssisted? }`. | Forwards to `N8N_GUARDRAIL_TEST_URL` (`live` mode). | Runs real Supabase `publish_log` trigger test (if Supabase configured) or simulates all 3 guardrails and returns `outcome`, `evidence`, and `steps[]`. |

---

### 2.2 Outer Portfolio Endpoints (`d:\Projects2026\n8n-project-show\src\app\api\*`)

| Group | Route Paths | Count | Purpose |
|---|---|---|---|
| **HR Demo** | `/api/hr/health`, `/api/hr/companies`, `/api/hr/roles`, `/api/hr/policies`, `/api/hr/chat`, `/api/hr/coach`, `/api/hr/apply`, `/api/hr/login`, `/api/hr/logout`, `/api/hr/candidates`, `/api/hr/action` | 11 | Health, tenant company/role/policy feeds, Ask HR RAG, PDF CV coach & apply, recruiter HS256 cookie auth, candidate pipeline & invite/reject actions. |
| **Mozakra** | `/api/mozakra/start`, `/api/mozakra/state`, `/api/mozakra/next`, `/api/mozakra/grade`, `/api/mozakra/overview` | 5 | Start study session, read progress state, fetch next question, grade answers, overview telemetry. |
| **Dawaa Pharmacy** | `/api/pharmacy/message`, `/api/pharmacy/state`, `/api/pharmacy/decision`, `/api/pharmacy/reset` | 4 | Patient order flow, workflow state polling, pharmacist approval/rejection, demo reset. |
| **Fenjan Café** | `/api/fenjan/chat`, `/api/fenjan/status`, `/api/fenjan/special` | 3 | Café ordering DM chat, 5s order status poll, daily specials feed. |

---

## 3. Match-Day Studio Database, Triggers & Storage (`Supabase`)

Defined in [supabase/migrations/20260101000000_match_day_studio.sql](file:///d:/Projects2026/n8n-project-show/depi-final-project/supabase/migrations/20260101000000_match_day_studio.sql):

- **Core Tables (11):** `matches`, `sponsors`, `playbook_chunks` (`vector(1536)` + HNSW cosine index), `content_packages` (`drafting | in_review | changes_requested | approved | rejected | published`), `post_variants` (`x | instagram | linkedin`, `en | ar-eg`), `compliance_checks`, `grounded_claims`, `design_briefs`, `approvals`, `publish_log`, `audit_log`.
- **Database Triggers (Hard Enforcement):**
  - `trg_guardrail1_publish_log` (`BEFORE INSERT ON publish_log`) and `trg_guardrail1_content_packages` (`BEFORE UPDATE OF status ON content_packages`): run `enforce_human_approval_before_publish()`. Any attempt to insert into `publish_log` or change package status to `'published'` raises `GUARDRAIL_1_VIOLATION` (`P0001`) unless `public.approvals` contains a row with `decision = 'approved'` and a non-empty `reviewer_name`.
  - `trg_audit_log_immutable` (`BEFORE UPDATE OR DELETE ON audit_log`): raises `AUDIT_LOG_IMMUTABLE` (`P0002`), keeping `audit_log` strictly append-only.
- **RPC Function:** `match_playbook_chunks(query_embedding vector(1536), match_count int)` for cosine similarity RAG retrieval.
- **Storage Buckets & Realtime:** Private buckets `playbooks` and `reports`; Supabase Realtime enabled on `content_packages`, `approvals`, and `audit_log`.

---

## 4. What Is Needed to Make the Portal Live & Publish Real Posts

Today, pressing **Approve** in the portal records a real human sign-off (`public.approvals` + sets `content_packages.status = 'approved'`), which unlocks the PostgreSQL publish gate. **The portal itself never calls X, Instagram, or LinkedIn APIs directly**—publishing is performed exclusively by **n8n Workflow 3** after verifying human approval.

To switch from Demo Mode to live generation and real social publishing:

1. **Deploy & Migrate Supabase:**
   - Run `supabase/migrations/20260101000000_match_day_studio.sql` and `supabase/seed.sql` on your Supabase project.
   - Ensure reviewers signing in via Supabase Auth carry `role: "reviewer"` in `app_metadata` or `user_metadata` (matched by the RLS policy `"Reviewer insert approvals"`).
2. **Set All 7 Portal Environment Variables (Vercel & `.env.local`):**
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `N8N_INTAKE_WEBHOOK_URL` (e.g. `https://<n8n-host>/webhook/match-intake`)
   - `N8N_PLAYBOOK_INGEST_URL` (e.g. `https://<n8n-host>/webhook/playbook-ingest`)
   - `N8N_GUARDRAIL_TEST_URL` (e.g. `https://<n8n-host>/webhook/guardrail-test`)
   - `N8N_SHARED_SECRET` (checked against `x-portal-secret` in every n8n Webhook node)
3. **Configure Credentials Inside n8n:**
   - **Supabase Postgres / Service Role API** (for writing pipeline tables, Storage `playbooks`/`reports`, and reading `approvals`).
   - **LLM + Embeddings Credentials** (OpenAI / Gemini / Anthropic for agents + `1536`-dim embeddings matching `vector(1536)` in `playbook_chunks`).
   - **Slack App Bot Token + Signing Secret** (interactive approval buttons & `@MatchDesk` mention events).
   - **Social Platform Publishing Credentials (Workflow 3A):**
     - **X (Twitter) API v2 (`OAuth 2.0` / `OAuth 1.0a`):** Scopes `tweet.read tweet.write users.read`. Calls `POST https://api.twitter.com/2/tweets` with the approved `en` and/or `ar-eg` `post_variants` body (`<= 280` chars).
     - **Instagram (Meta Graph API — Business/Creator Account linked to a Facebook Page):** Two-step media publish:
       1. `POST https://graph.facebook.com/v21.0/{ig_user_id}/media` with `image_url` (public HTTPS URL — e.g. rendered asset from `design_briefs` or fallback match card image in public Storage) + `caption`.
       2. `POST https://graph.facebook.com/v21.0/{ig_user_id}/media_publish` with `creation_id`.
       - *Important:* Instagram Graph API rejects text-only posts (`image_url` or video is mandatory).
     - **LinkedIn Posts API (`OAuth 2.0`):** Scope `w_organization_social` (Company Page) or `w_member_social` (personal profile). Calls `POST https://api.linkedin.com/rest/posts` with `LinkedIn-Version` header and approved LinkedIn post copy.
4. **Return Optional `steps[]` From Webhooks:**
   - Adding a `steps: ExecutionTraceStep[]` array to webhook responses lets the portal's `<ExecutionTrace />` display live n8n node timings and evidence in `"Live n8n / Supabase"` mode automatically.

---

## 5. Required Structure for All 5 n8n Workflows

### End-to-End Architecture

```mermaid
flowchart LR
  Portal["Match-Day Studio Portal (Next.js)"] -->|"/api/n8n/intake (x-portal-secret)"| WF1["Workflow 1: Studio Pipeline"]
  Portal -->|"/api/n8n/playbook-ingest"| WF5["Workflow 5: Playbook Ingestion"]
  Portal -->|"/api/n8n/guardrail-test"| WF3C["Workflow 3C: Guardrail Tests"]
  Portal -->|"PATCH / POST /api/approvals"| DB["Supabase Postgres + pgvector + Storage"]
  WF1 -->|"Write drafts, checks, claims, briefs"| DB
  WF5 -->|"Write 1536-dim chunks"| DB
  WF1 -->|"Send review card"| Slack["Slack Channel & Media Desk"]
  Slack -->|"Button clicks"| WF2["Workflow 2: Slack Interactions"]
  Slack -->|"@mention thread"| WF4["Workflow 4: Slack Media Desk Agent"]
  WF2 -->|"Insert approval or trigger rewrite"| DB
  WF2 -->|"Feedback revision"| WF1
  WF4 -->|"Tools + in-thread approve"| DB
  WF3A["Workflow 3A: Scheduled Publisher (Cron)"] -->|"Publish ONLY approved rows"| Social["X / Instagram / LinkedIn APIs"]
  WF3A -->|"Insert publish_log (trigger-guarded)"| DB
  WF3B["Workflow 3B: Weekly Proof PDF (Mon 08:00)"] -->|"Store PDF"| DB
```

### Standard `<ExecutionTrace />` Response Contract for Webhooks

Whenever Workflow 1, Workflow 3C, or Workflow 5 responds to the portal, optionally include `steps[]` so the portal UI renders real live execution telemetry:

```json
{
  "id": "compliance-rag",
  "title": "Check sponsor rules via Playbook RAG",
  "layer": "n8n workflow",
  "status": "done",
  "durationMs": 420,
  "evidence": {
    "tone_score": 0.94,
    "banned_found": [],
    "chunks_matched": 3
  }
}
```

- Valid `layer`: `"Portal" | "n8n workflow" | "Supabase DB trigger" | "Storage" | "Database"`
- Valid `status`: `"pending" | "running" | "done" | "blocked" | "failed"`

---

### Workflow 1: `Studio Pipeline` (Match Intake -> Bilingual Review Package)

- **Triggers (3):**
  1. `Webhook` (`POST /webhook/match-intake`) — called by `/api/n8n/intake` with `{ job_id, external_id, payload }`.
  2. `Schedule Trigger` (`*/5 * * * *`) — polls Google Sheet Content Calendar for pending rows.
  3. `Webhook` (`/webhook/match-revise`) — called by Workflow 2 when `changes_requested` occurs.
- **Recommended Node Flow:**
  1. **Security Check (`IF`):** Verify `$json.headers['x-portal-secret'] === $env.N8N_SHARED_SECRET`; return HTTP `401` if invalid.
  2. **Upsert Match (`Postgres`):** `INSERT INTO matches (external_id, payload, status) ... ON CONFLICT (external_id) DO UPDATE ... RETURNING id`.
  3. **Fast Portal Ack (`Respond to Webhook`, within 8s):** Return HTTP `202` `{ job_id, match_id, status: "queued", steps: [...] }` immediately after match upsert (matching `callN8nWebhook(..., 8000)` in `src/app/api/n8n/intake/route.ts` so the portal polls `/api/matches/[id]` cleanly without falling back).
  4. **Load Rules & Context (`Postgres` + `HTTP/Vector Tool`):** Query `public.sponsors` for `payload.sponsor` AND embed sponsor query (`1536`-dim) -> call `match_playbook_chunks(query_embedding, 6)`.
  5. **Agent 1 — Match Stats Researcher (`AI Agent / LLM`):** Extract verified score, winner, MVP KDA/damage share, gold diff, and Barons strictly with exact JSON paths (`payload.mvp.kda`, `payload.key_stats.gold_diff_at_25`, etc.).
  6. **Agent 2 — Bilingual Social Writer (`AI Agent / LLM`):** Draft 6 variants (`x`, `instagram`, `linkedin` x `en`, `ar-eg` Egyptian Arabic) respecting required tags and tone notes.
  7. **Agent 3 — Sponsor Compliance Editor (`AI Agent / LLM`):** Check drafts against sponsor rules + retrieved playbook chunks -> output `passed`, `banned_found[]`, `missing_disclaimers[]`, `tone_score`, `claims[]` (`claim`, `source_path`, `verified`).
  8. **Node-Code Validator & Rewrite Loop (`Code` + `IF`, max 2 rounds):**
     - Enforce character limits (`X <= 280`, `IG <= 2200`, `LI <= 3000`), zero banned brands, zero unverified claims (`verified === true`).
     - If invalid and `rewrite_rounds < 2`, increment `rewrite_rounds` and loop back to Writer with exact failure list.
     - If `rewrite_rounds >= 2` and still flagged, mark package `changes_requested` and escalate to human in Slack.
  9. **Agent 4 — Visual/Designer Brief + IP/AI Gate (`AI Agent` + `Code`):** Generate `design_briefs` JSON (`width`, `height`, `layout`, `copy_hierarchy`, `asset_license`, `ai_assisted`), rejecting `none`/`unlicensed`/`fanart` licenses.
  10. **Persist Package (`Postgres` Transaction):** Insert `content_packages` (`status = 'in_review'` or `'changes_requested'`), `post_variants` (6 rows), `compliance_checks`, `grounded_claims`, `design_briefs`, and append `package.ready_for_review` to `audit_log`.
  11. **Notify Slack (`Slack` Block Kit):** Post summary + EN/AR previews + `Approve`, `Request Changes`, `Reject` buttons carrying `package_id`.

---

### Workflow 2: `Slack Interactions` (Human Sign-Off & Revision Loop)

- **Trigger:** `Webhook` (`POST /webhook/slack-actions`) configured as Slack Interactivity Request URL.
- **Recommended Node Flow:**
  1. **Verify Slack Signature (`Code`):** Validate `X-Slack-Signature` & timestamp against `SLACK_SIGNING_SECRET`.
  2. **Parse Interactive Payload (`Code`):** Extract Slack user's real display name (`reviewer_name`), `action_id` (`approve | request_changes | reject`), `package_id`, and modal comment text.
  3. **Validate Decision Gate (`IF`):** Require non-empty `comment` (>= 3 chars) for `request_changes` or `reject`; otherwise open Slack modal prompting for feedback.
  4. **Record Decision (`Postgres`):**
     - `INSERT INTO approvals (package_id, reviewer_name, decision, comment)`.
     - `UPDATE content_packages SET status = <mapped_status> WHERE id = package_id`.
     - `INSERT INTO audit_log (actor, action, entity, entity_id, meta)`.
  5. **Revision Branch (`IF decision === 'changes_requested'`):** Call Workflow 1 (`/webhook/match-revise`) passing `package_id` and `comment` so drafts rewrite automatically with human feedback.
  6. **Update Slack Message (`Slack`):** Replace interactive buttons with timestamped confirmation showing reviewer's name and decision.

---

### Workflow 3: `Scheduled Publisher, Weekly Proof PDF & Guardrail Tests`

This workflow has **three independent trigger branches** sharing the same Supabase Postgres connection:

#### Branch 3A — Scheduled Live Publisher (`Schedule Trigger`, e.g. every `15 min` or `Hourly`)
1. **Query Approved Packages (`Postgres`):**
   ```sql
   SELECT cp.id AS package_id, m.external_id, a.id AS approval_id, a.reviewer_name
   FROM public.content_packages cp
   JOIN public.matches m ON m.id = cp.match_id
   JOIN LATERAL (
     SELECT id, reviewer_name FROM public.approvals
     WHERE package_id = cp.id AND decision = 'approved'
       AND length(trim(reviewer_name)) > 0
     ORDER BY decided_at DESC LIMIT 1
   ) a ON true
   WHERE cp.status = 'approved';
   ```
2. **Fetch Post Variants & Design Briefs (`Postgres`):** Load `post_variants` (`x`, `instagram`, `linkedin` — choose primary EN or publish both EN & AR threads per channel policy) and `design_briefs` media asset URL.
3. **Verify Not Already Published (`Postgres`):** Skip any `(package_id, platform)` already recorded in `publish_log` (idempotency guard against duplicate posts).
4. **Publish Per Platform (`Switch` / `HTTP Request` Nodes):**
   - **X:** `POST https://api.twitter.com/2/tweets` -> extract `tweet_id`.
   - **Instagram:** Generate/fetch public image URL -> `POST /media` container -> `POST /media_publish`.
   - **LinkedIn:** `POST https://api.linkedin.com/rest/posts`.
5. **Log & Mark Published (`Postgres`):**
   - `INSERT INTO publish_log (package_id, platform, approved_by)` — protected by `trg_guardrail1_publish_log`.
   - Once all target platforms succeed, `UPDATE content_packages SET status = 'published' WHERE id = package_id` — protected by `trg_guardrail1_content_packages`.
   - `INSERT INTO audit_log` with platform post IDs/URLs in `meta`.
6. **Failure Handling:** On social API rate limit / 4xx / 5xx, keep status `'approved'`, log `publish.failed` into `audit_log`, and alert Slack rather than silently failing.

#### Branch 3B — Weekly Sponsor Deliverables Proof PDF (`Schedule Trigger`: Mondays `08:00`)
1. **Query Last 7 Days Published Deliverables (`Postgres`):** Join `publish_log`, `content_packages`, `matches`, `approvals`, `compliance_checks`.
2. **Compile HTML -> PDF (`Code` + PDF Generator / Gotenberg / HTML-to-PDF Node):** Group delivered posts by sponsor, tone scores, timestamps, and named human approvers.
3. **Upload to Storage (`HTTP Request` -> Supabase Storage `reports` bucket)** & log `report.weekly_compiled` into `audit_log` so **Reports** displays the live proof PDF.

#### Branch 3C — Live Guardrail Verification Webhook (`Webhook`: `POST /webhook/guardrail-test`)
1. **Verify `x-portal-secret`.**
2. **Route by `testType` (`Switch`):**
   - `auto_publish`: Attempt `INSERT INTO publish_log` inside a `Try / Catch` (with `Continue On Fail` enabled) for `packageId`. Catch `GUARDRAIL_1_VIOLATION` -> return `outcome: "BLOCKED"` (or `"PASSED"` if approved) + `steps[]` with `layer: "Supabase DB trigger"`.
   - `grounding`: Fetch `matches.payload` and run Guardrail 2 verification against `claimText` -> return `BLOCKED` / `PASSED` + `steps[]`.
   - `ip_disclosure`: Validate `assetLicense` & `aiAssisted` -> return `BLOCKED` / `PASSED` + `steps[]`.

---

### Workflow 4: `Slack Media Desk Agent` (Conversational In-Thread Drafting)

- **Trigger:** `Slack Trigger` (`app_mention` event).
- **Recommended Node Flow:**
  1. **Load Thread Context (`Slack`):** Fetch thread replies so follow-up edits keep context.
  2. **AI Agent with 4 Structured Tools:**
     - `get_match_payload(external_id)` -> queries `public.matches`.
     - `get_sponsor_rules(sponsor_name)` -> queries `public.sponsors`.
     - `search_playbook(query)` -> embeds query & calls `match_playbook_chunks`.
     - `validate_draft(platform, text, payload)` -> checks char limit, banned brands, and numeric claims against match stats.
  3. **Upsert Draft Package & Post In-Thread Reply (`Postgres` + `Slack`):** Save generated package to Supabase (`in_review`) and post EN/AR drafts into the Slack thread with inline **Approve / Request Changes / Reject** buttons (handled by Workflow 2).

---

### Workflow 5: `Playbook Ingestion` (PDF -> pgvector RAG Index)

- **Trigger:** `Webhook` (`POST /webhook/playbook-ingest`) called by `/api/n8n/playbook-ingest` with `{ storage_path, filename, sponsor_id }`.
- **Recommended Node Flow:**
  1. **Security Check (`IF`):** Verify `x-portal-secret`.
  2. **Download PDF (`HTTP Request`):** `GET ${SUPABASE_URL}/storage/v1/object/playbooks/${storage_path}` with `Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}`.
  3. **Extract Text (`Extract from File` PDF Node):** Parse text page-by-page.
  4. **Chunk Text (`Code` Node):** Split into `~400-800` character rule chunks keeping `source_page` metadata.
  5. **Generate Embeddings (`Embeddings OpenAI / Google` node, 1536 dims):** Match `embedding vector(1536)` in `playbook_chunks`.
  6. **Insert Chunks & Audit (`Postgres`):** Batch `INSERT INTO playbook_chunks (sponsor_id, content, embedding, source_page)` and append `playbook.ingested` to `audit_log`.
  7. **Respond to Webhook (`200 OK`):** Return `{ chunks_added, storage_path, steps: [...] }`.

---

## 6. Live Go-Live Verification Checklist

1. Apply Supabase SQL migration + seed data (`20260101000000_match_day_studio.sql` & `seed.sql`).
2. Add all 7 env vars to Vercel (`N8N_*` + `SUPABASE_*`) and redeploy `depi-final-project` from `main` (`64eda0b`).
3. Verify the sidebar pill changes from **Demo data** to **Live**.
4. In **Playbook**, click **Load sample playbook** (or upload a sponsor PDF) and verify Workflow 5 returns `chunks_added > 0` with `Live n8n / Supabase` steps.
5. Click **Run demo match** -> verify HTTP `202`, Workflow 1 finishes writing variants/checks/claims/briefs, and the package appears in **Approvals**.
6. Edit or approve a package in **Approvals** using your Supabase reviewer account (or Slack button).
7. Trigger/wait for **Workflow 3A** -> confirm the real X / Instagram / LinkedIn posts appear, `publish_log` has the rows, and the package status becomes `published`.
8. In **Guardrails**, run `Violating: Unapproved package` -> confirm `BLOCKED` from the live PostgreSQL `trg_guardrail1_publish_log` trigger.
