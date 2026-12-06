# Match-Day Studio Portal — Full Technical & Functional Report

**Project:** Match-Day Studio Portal (*Esports Match-Day Content & Sponsor Compliance Studio*)  
**Repository:** `https://github.com/soliman-soli/DEPI-Final-Project.git`  
**App Directory:** `depi-final-project/`  
**Stack:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Radix UI / shadcn-style primitives, Framer Motion, Recharts, `cmdk`, Supabase (PostgreSQL, `pgvector`, Auth, Storage, Realtime), and n8n Webhooks.

---

## 1. Executive Overview & Problem Solved

Esports media teams need to publish post-match recaps, player MVP highlights, and bilingual social posts within minutes of a series ending—without breaching strict sponsor contracts (mandatory hashtags, official disclaimers, banned rival mentions, and brand tone) or publishing unverified statistics.

**Match-Day Studio Portal** is the control plane and review workspace for an **n8n multi-agent automation pipeline**. It enforces three core ethics and compliance guardrails across both the workflow layer and PostgreSQL triggers:

1. **Zero Auto-Publishing (Guardrail 1):** Nothing can transition to `published` or be inserted into `publish_log` unless an explicit human approval record (`approvals.decision = 'approved'` with a non-empty `reviewer_name`) exists for that package.
2. **Fact & Stat Grounding (Guardrail 2):** Every score, MVP KDA, damage share, gold differential, and objective count in generated copy is traced to a verified JSON `source_path` in the ingested match payload (`grounded_claims`).
3. **IP & Disclosure Compliance (Guardrail 3):** Designer briefs record `asset_license` and `ai_assisted` disclosure flags, blocking unlicensed third-party artwork and ensuring AI-assisted visuals are labeled.

---

## 2. Tech Stack & Project Structure

### Key Dependencies (`package.json`)
- **Framework & Language:** `next` (`15.5.29` resolved from `^15.3.2`), `react` / `react-dom` (`^19.1.0`), `typescript` (`^5.8.3`, strict mode)
- **Styling & UI Primitives:** `tailwindcss` (`^4.1.8`), `@tailwindcss/postcss`, `@radix-ui/react-dialog`, `@radix-ui/react-select`, `@radix-ui/react-separator`, `@radix-ui/react-slot`, `@radix-ui/react-tabs`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`
- **Motion, Charts, Navigation & Feedback:** `framer-motion` (`^12.16.0`), `recharts` (`^2.15.3`), `cmdk` (`^1.1.1`), `next-themes` (`^0.4.6`), `sonner` (`^2.0.5`), `zod` (`^3.25.46`)
- **Backend & Database:** `@supabase/supabase-js` (`^2.49.8`), `@supabase/ssr` (`^0.6.1`), `tsx` (`^4.19.4`)

### Repository Layout
```text
depi-final-project/
├── docs/
│   ├── n8n-contract.md                  # 5-workflow integration & webhook specification
│   └── PROJECT_REPORT.md                # This comprehensive report
├── scripts/
│   └── seed.ts                          # CLI seed script (npm run seed)
├── supabase/
│   ├── migrations/
│   │   └── 20260101000000_match_day_studio.sql  # Schema, HNSW vector, triggers, RLS, Realtime
│   └── seed.sql                         # SQL seed (3 matches, 2 sponsors, bilingual packages)
└── src/
    ├── app/
    │   ├── globals.css                  # Design tokens, dark/light vars, reduced motion
    │   ├── layout.tsx                   # Fonts (Inter, IBM Plex Sans Arabic, JetBrains Mono) + Providers
    │   ├── not-found.tsx                # 404 EmptyState page
    │   ├── page.tsx                     # Marketing Home (/)
    │   ├── dashboard/page.tsx           # Overview (/dashboard)
    │   ├── matches/page.tsx             # Matches DataTable (/matches)
    │   ├── matches/[id]/page.tsx        # Match Detail: Scoreboard, JsonViewer, Timeline
    │   ├── packages/[id]/page.tsx       # Bilingual Package Detail (/packages/[id])
    │   ├── approvals/page.tsx           # Split-View Approvals Workspace (/approvals)
    │   ├── playbook/page.tsx            # Playbook PDF Upload, RAG Search & Sponsors (/playbook)
    │   ├── guardrails/page.tsx          # Guardrails Verification Tests (/guardrails)
    │   ├── reports/page.tsx             # Weekly Sponsor Deliverables Proof PDFs (/reports)
    │   ├── audit/page.tsx               # Append-Only Audit Log + CSV Export (/audit)
    │   ├── architecture/page.tsx        # n8n Automation (5 Workflows) (/architecture)
    │   └── api/                         # 12 Server Route Handlers
    ├── components/
    │   ├── providers.tsx                # ThemeProvider, I18nProvider, AuthProvider, MotionConfig, Toaster
    │   ├── status-badge.tsx             # Semantic dot + label status badge
    │   ├── demo/demo-match-fab.tsx      # DemoMatchRunner modal
    │   ├── layout/
    │   │   ├── command-palette.tsx      # cmdk ⌘K / Ctrl+K launcher
    │   │   └── portal-shell.tsx         # Marketing top nav vs Workspace Sidebar + Topbar
    │   ├── react-bits/
    │   │   ├── blur-text.tsx            # Hero headline blur entrance
    │   │   ├── count-up.tsx             # 600ms one-time StatCard counter
    │   │   └── spotlight-card.tsx       # Low-opacity (<=6%) cursor spotlight card
    │   ├── studio/
    │   │   ├── assistant-button.tsx     # 40px Studio Assistant drawer/popover
    │   │   ├── empty-state.tsx          # Restrained icon + sentence + action
    │   │   ├── json-viewer.tsx          # Formatted JSON block with copy button
    │   │   ├── page-transition.tsx      # 150ms crossfade + 4px RTL-aware slide
    │   │   ├── scoreboard.tsx           # Match scoreboard (teams, series score, game bars, MVP)
    │   │   ├── stat-card.tsx            # KPI metric card
    │   │   └── timeline.tsx             # 6-stage pipeline timeline
    │   └── ui/                          # badge, button, card, dialog, input, skeleton, table, tabs
    ├── hooks/
    │   └── use-realtime-feed.ts         # Supabase Realtime + local custom event listener
    └── lib/
        ├── utils.ts                     # cn() class merger
        ├── auth/context.tsx             # Supabase Auth + Demo Reviewer fallback
        ├── data/
        │   ├── seed-data.ts             # Initial seeded records
        │   ├── mock-store.ts            # Global in-memory mutable Demo Store
        │   └── studio-repository.ts     # Dual-mode Supabase / Demo Store data layer
        ├── i18n/
        │   ├── en.ts                    # English dictionary
        │   ├── ar.ts                    # Arabic dictionary
        │   └── context.tsx              # EN/AR toggle + document dir="rtl"/"ltr"
        ├── n8n/client.ts                # Server-side webhook POST client (x-portal-secret)
        └── supabase/
            ├── client.ts                # Browser SSR client + configuration guard
            ├── server.ts                # Admin server client + configuration guard
            └── types.ts                 # Strict TypeScript interfaces for all entities
```

---

## 3. UI & Design System

The interface follows a restrained, high-density workspace design system inspired by Linear, Vercel, Stripe Dashboard, and Supabase:

### Visual Rules & Spacing
- **4px Grid:** Consistent spacing scale (`4`, `8`, `12`, `16`, `24`, `32`, `48`, `64`), `24–32px` page padding, `16–20px` card padding.
- **Radii:** `6px` badges/chips, `8px` inputs/buttons, `12px` cards/panels.
- **Borders & Elevation:** `1px` hairlines (`rgba(255,255,255,0.06)` default / `0.10` strong in dark; `#E3ECE9` default / `#CFDEDA` strong in light). Dark mode uses flat surface steps instead of shadows; light mode uses one subtle layered shadow (`0 1px 2px rgba(11,31,27,0.04), 0 4px 12px rgba(11,31,27,0.04)`).
- **Subtle Brand Presence:** Brand emerald marks only primary actions and active states; status indicators use small colored dots + neutral/muted fills. The home hero uses a single faint (`<= 8%` opacity) radial emerald glow (`.hero-glow-subtle`).

### Color Tokens (`src/app/globals.css`)
| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `--canvas` | `#F7FAF9` | `#070D0C` | App canvas background |
| `--panel` | `#FFFFFF` | `#0B1412` | Cards, sidebar, topbar, tables |
| `--elevated` | `#FFFFFF` | `#101C19` | Secondary buttons, nested panels |
| `--hover` | `#F0F6F4` | `#14231F` | Table row hover, active nav background |
| `--border` | `#E3ECE9` | `rgba(255,255,255,0.06)` | Hairline dividers |
| `--text` | `#0B1F1B` | `#EAF5F2` | Primary headings & body text |
| `--text-2` | `#4F6B64` | `#9DB8B1` | Secondary labels & metadata |
| `--text-3` | `#7C968F` | `#6B8A83` | Muted timestamps & table headers |
| `--primary` | `#059669` | `#10B981` | Primary CTA, active 2px indicator, success |
| `--warning` | `#F59E0B` | `#F59E0B` | Changes requested / flagged status |
| `--danger` | `#F43F5E` | `#F43F5E` | Rejected / blocked / destructive actions |
| `--info` | `#0D9488` | `#2DD4BF` | In review / drafting status |

### Typography & Bilingual RTL (`EN` / `AR`)
- **Fonts:** `Inter` (`font-feature-settings: "cv11", "ss03"`) for Latin UI, `IBM Plex Sans Arabic` for Arabic, and `JetBrains Mono` for match IDs, JSON payloads, source paths, and timestamps. Weights are restricted to `400` (body), `500` (labels/nav/buttons), and `600` (headings). All numeric values use `tabular-nums`.
- **i18n & RTL (`src/lib/i18n/context.tsx`):** `I18nProvider` persists language selection (`en` / `ar`) in `localStorage` and updates `document.documentElement.lang` and `dir` (`ltr` vs `rtl`). Every layout, sidebar, icon, and padding class uses CSS logical properties (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start`, `text-end`, `rtl:rotate-180`).

### Motion & React Bits (`prefers-reduced-motion` Compliant)
- **MotionConfig (`reducedMotion="user"`):** Wraps the entire app in `src/components/providers.tsx`.
- **Page Transitions (`PageTransition`):** `150ms` crossfade + `4px` horizontal slide (`cubic-bezier(0.2, 0, 0, 1)`), automatically mirrored in RTL.
- **Layout Indicators:** Sidebar active `2px` bar uses Framer Motion `layoutId="sidebar-active"`.
- **Restrained React Bits:**
  - `BlurText`: Used only on the Home (`/`) hero headline.
  - `CountUp`: `600ms` single-play count-up on view for Overview `StatCard` numbers.
  - `SpotlightCard`: Low-opacity (`<= 6%`) radial cursor highlight on the 3 Home Guardrails cards.

---

## 4. App Shell & Global UX Features

1. **Dual Shell (`src/components/layout/portal-shell.tsx`):**
   - **Marketing (`/`):** Slim `56px` sticky header containing brand logo, section/route links (`Pipeline`, `Guardrails`, `Architecture`), theme toggle, language toggle, and a single primary **`Open dashboard`** button.
   - **Workspace (App Routes):** Sticky-flex layout with a collapsible sidebar (`240px` expanded / `64px` collapsed persisted in `localStorage`, drawer on mobile, automatically positioned on the right in RTL) organized into three groups:
     - **Workspace:** `Overview`, `Matches`, `Approvals` (with live pending count badge)
     - **Compliance:** `Playbook`, `Guardrails`
     - **Insights:** `Reports`, `Audit Log`, `Architecture`
   - **Top Bar (`56px`):** Displays the active page title on the start side, and the Command Palette trigger (`Search or jump to... ⌘K`), language toggle, theme toggle, and signed-in user menu (with a subtle `Demo data` badge when Supabase isn't configured) on the end side.
2. **Command Palette (`src/components/layout/command-palette.tsx`):** Powered by `cmdk`, triggered via `⌘K` / `Ctrl+K` or the topbar search button to jump to any route, run a demo match, toggle dark/light theme, or switch EN/AR.
3. **Studio Assistant (`src/components/studio/assistant-button.tsx`):** A compact `40px` circular button anchored at `bottom-5 end-5` that opens a `360px` panel with 3 suggested questions (*"Why was this post blocked?"*, *"Which claims were unsupported?"*, *"Who approved this package?"*) plus a free-text input querying live `/api/audit` and `/api/approvals` records.
4. **Demo Match Simulator (`src/components/demo/demo-match-fab.tsx`):** Triggered from the Home hero CTA, the Overview header button, or Command Palette (`OPEN_DEMO_MODAL_EVENT`). Dispatches a sample LCK Bo3 payload (`T1` vs `Hanwha Life`) to `/api/n8n/intake`, steps through the pipeline progress, emits a Realtime refresh event, and links directly to `/approvals` and `/matches/[id]`.

---

## 5. Page-by-Page Breakdown

| Route | Title | Purpose & Key Functionality |
|---|---|---|
| `/` | **Home** | Hero with `BlurText` headline, `"Open dashboard"` + `"Run demo match"` CTAs; live component preview (`Scoreboard` + compliance checklist + decision buttons); 4-step **How it works** horizontal stepper; 3 **Guardrails** `SpotlightCard`s; compact 5-workflow **Automation** list; footer. |
| `/dashboard` | **Overview** | Page header with `"Run demo match"` button + date badge; 4 `StatCard`s with `CountUp`; Recharts `AreaChart` (`1.5px` stroke, `8%` gradient fill) for **Posts per week**; **Rejections by reason** horizontal bar list; compact 8-item **Activity** feed with relative timestamps. |
| `/matches` | **Matches** | Sortable `DataTable` (`40px` rows) listing match external IDs, league, teams & series score, package status badge, package count, and updated date. |
| `/matches/[id]` | **Match Detail** | Left: `Scoreboard` (team tags, game win/loss bars, series score, MVP row with KDA) + `JsonViewer` with copy button. Right: 6-stage `Timeline` (`Researcher` → `Writer` → `Compliance` → `Validator` → `Designer` → `Awaiting approval`) + package summary. |
| `/packages/[id]` | **Package Detail** | Underline platform tabs (`X`, `Instagram`, `LinkedIn`) showing English (`ltr`) and Egyptian Arabic (`ar-eg`, `dir="rtl"`) side-by-side with live character counts vs platform limits (`280` / `2200` / `3000`), compliance checklist, design brief, and grounded claims table. |
| `/approvals` | **Approvals** | Split-view workspace: left package queue list; right full bilingual package inspector + compliance checklist + design brief + grounded claims table + decision history. Sticky footer with **Approve** (optimistic UI + 10s Undo toast), **Request changes** (modal requiring comment), and **Reject** (modal requiring reason). Enforces signed-in reviewer attribution. |
| `/playbook` | **Playbook** | PDF upload dropzone storing files in Supabase Storage (`playbooks` bucket) and triggering Playbook Ingestion; indexed chunk counter; semantic **Similarity search** tester showing matching excerpts + similarity scores; **Sponsors** `DataTable` + **Add sponsor** form (tags, disclaimers, banned rival brands, tone notes). |
| `/guardrails` | **Guardrails** | Three standalone verification panels (**Zero Auto-Publishing**, **Fact and Stat Grounding**, **IP and Disclosure**) with customizable test inputs, **"Run test"** buttons calling `/api/n8n/guardrail-test`, and `PASS`/`BLOCKED` badge + JSON evidence output. |
| `/reports` | **Reports** | `DataTable` of weekly Sponsor Deliverables Proof PDFs (`Preview` modal + `Download` summary action) and a **Per-sponsor summary** table showing published post counts and compliance rates. |
| `/audit` | **Audit Log** | Filterable (by actor/action text and entity dropdown), append-only `audit_log` `DataTable` with mono entity IDs and client-side **Export CSV** download. |
| `/architecture` | **n8n Automation** | 4-column flow diagram (`n8n` → `Supabase` → `Slack` → `Portal`) + interactive list/detail view for all **5 workflows**: `Studio Pipeline`, `Slack Interactions`, `Scheduled Jobs and Guardrail Tests`, `Slack Media Desk Agent`, and `Playbook Ingestion`. |
| `*` (404) | **Not Found** | Clean `EmptyState` returning to Overview (`/dashboard`). |

---

## 6. Backend Architecture, API Routes & Dual-Mode Data Layer

### Server Route Handlers (`src/app/api/`)
All n8n webhooks and privileged Supabase operations run strictly on the server so secrets (`N8N_SHARED_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`) are never exposed to the browser.

| Endpoint | Method(s) | Purpose |
|---|---|---|
| `/api/dashboard` | `GET` | Aggregates KPIs, weekly post metrics, rejection reasons, and recent `audit_log` events. |
| `/api/matches` | `GET` | Lists matches joined with their `content_packages` status. |
| `/api/matches/[id]` | `GET` | Returns a single match and its hydrated `content_package`. |
| `/api/packages/[id]` | `GET` | Returns a hydrated package (`variants`, `compliance`, `claims`, `briefs`, `approvals`, `publishLogs`). |
| `/api/approvals` | `GET`, `POST` | `GET`: lists all hydrated packages. `POST`: Zod-validates reviewer name & mandatory comments for `changes_requested`/`rejected`, inserts `approvals`, updates `content_packages.status`, and appends `audit_log`. |
| `/api/sponsors` | `GET`, `POST`, `DELETE` | CRUD management for sponsor rules (required tags, disclaimers, banned brands, tone notes). |
| `/api/playbook/search` | `GET` | Searches indexed `playbook_chunks` by query (`q`, `count`) and returns similarity scores. |
| `/api/reports` | `GET` | Lists weekly proof PDFs (from Supabase Storage `reports` bucket or demo archive) + per-sponsor summary. |
| `/api/audit` | `GET` | Returns filtered `audit_log` rows (`actor`, `entity`). |
| `/api/n8n/intake` | `POST` | Validates match payload with Zod, forwards to `N8N_INTAKE_WEBHOOK_URL` with `x-portal-secret`, or creates a full Demo Store package on fallback. |
| `/api/n8n/playbook-ingest` | `POST` | Validates `%PDF-` magic bytes & 10 MB limit, uploads to `playbooks` bucket, forwards to `N8N_PLAYBOOK_INGEST_URL`, or indexes fallback chunks. |
| `/api/n8n/guardrail-test` | `POST` | Runs `auto_publish`, `grounding`, or `ip_disclosure` probes against `N8N_GUARDRAIL_TEST_URL`, falling back to live DB trigger / payload grounding / license checks. |

### Dual-Mode Data & Realtime Synchronization
- **Repository (`src/lib/data/studio-repository.ts`):** Checks `isSupabaseServerConfigured()`. When valid Supabase URL/keys are present, it queries and mutates PostgreSQL via `@supabase/supabase-js`; otherwise it uses the persistent in-memory `globalThis.__matchDayStudioStore` (`src/lib/data/mock-store.ts`) preloaded from `src/lib/data/seed-data.ts`.
- **Realtime (`src/hooks/use-realtime-feed.ts`):** Subscribes to Supabase `postgres_changes` on `content_packages`, `approvals`, and `audit_log` when configured, and listens to the local `matchday-studio:realtime` browser event bus (`emitStudioRefresh`) so UI tables, Overview activity, and the Approvals pending badge update immediately after mutations.
- **Auth (`src/lib/auth/context.tsx`):** Integrates with Supabase Auth (`supabase.auth.getUser()`, `signInWithPassword()`, `signOut()`) when configured, and provides a one-click Demo Reviewer sign-in (`Nadia Mansour`) so `/approvals` always enforces named human sign-off.

---

## 7. Database Schema, Guardrail Triggers, RLS & Seed

Defined in `supabase/migrations/20260101000000_match_day_studio.sql`:

### Extensions & Tables (11 Tables)
- **Extensions:** `vector` (`pgvector`), `pgcrypto`
- **Tables:**
  1. `matches` (`id`, `external_id` unique, `payload` jsonb, `status`, `created_at`)
  2. `sponsors` (`id`, `name` unique, `required_tags[]`, `required_disclaimers[]`, `banned_brands[]`, `tone_notes`)
  3. `playbook_chunks` (`id`, `sponsor_id` FK, `content`, `embedding vector(1536)` with HNSW cosine index, `source_page`)
  4. `content_packages` (`id`, `match_id` FK, `status` check `drafting|in_review|changes_requested|approved|rejected|published`, `rewrite_rounds <= 2`)
  5. `post_variants` (`id`, `package_id` FK, `platform` check `x|instagram|linkedin`, `language` check `en|ar-eg`, `body`, `char_count`)
  6. `compliance_checks` (`id`, `package_id` FK, `passed`, `banned_found[]`, `missing_disclaimers[]`, `tone_score`, `notes`)
  7. `grounded_claims` (`id`, `package_id` FK, `claim`, `source_path`, `verified`)
  8. `design_briefs` (`id`, `package_id` FK, `platform`, `width`, `height`, `layout` jsonb, `copy_hierarchy` jsonb, `asset_license`, `ai_assisted`)
  9. `approvals` (`id`, `package_id` FK, `reviewer_id` FK `auth.users`, `reviewer_name` non-empty check, `decision` check `approved|changes_requested|rejected`, `comment`, `decided_at`)
  10. `publish_log` (`id`, `package_id` FK, `platform`, `published_at`, `approved_by`)
  11. `audit_log` (`id`, `actor`, `action`, `entity`, `entity_id`, `meta` jsonb, `at`)

### Database-Enforced Guardrails, RPC & Security
- **Guardrail 1 Trigger (`enforce_human_approval_before_publish()`):** Attached `BEFORE INSERT ON publish_log` and `BEFORE UPDATE OF status ON content_packages`. Raises SQLSTATE `P0001` (`GUARDRAIL_1_VIOLATION`) if `approvals` does not contain a row for that package with `decision = 'approved'` and a non-empty `reviewer_name`.
- **Immutable Audit Trigger (`block_audit_log_mutation()`):** Blocks any `UPDATE` or `DELETE` on `audit_log` (`AUDIT_LOG_IMMUTABLE`).
- **Vector Retrieval RPC:** `match_playbook_chunks(query_embedding vector(1536), match_count int)` performs cosine similarity search (`1 - (embedding <=> query_embedding)`).
- **RLS & Storage:** Authenticated users can read all tables; only JWT `reviewer` role can insert `approvals`; `audit_log` is insert-only; private Storage buckets `playbooks` and `reports` are provisioned with authenticated policies. Realtime is enabled on `content_packages`, `approvals`, and `audit_log`.
- **Seed (`supabase/seed.sql` & `scripts/seed.ts`):** Seeds 3 matches (`LCK-2026-W7-T1-GEN`, `LEC-2026-PO-G2-FNC`, `AL-2026-F-FLC-GKY`), 2 sponsors (`Vortex Energy`, `HyperPulse Gear`), 4 playbook chunks, packages in `published` / `in_review` / `changes_requested` states, bilingual variants, compliance checks, grounded claims, design briefs, approvals, publish logs, and audit entries.

---

## 8. n8n Multi-Agent Automation (5 Workflows)

```mermaid
flowchart LR
  A["1. Studio Pipeline<br/>(Webhook / Calendar / Revise)"] --> B["Supabase<br/>(matches, content_packages,<br/>variants, compliance, claims, briefs)"]
  B --> C["2. Slack Interactions<br/>(Approve / Changes / Reject)"]
  C --> B
  D["4. Slack Media Desk Agent<br/>(@mention thread drafting)"] --> B
  E["5. Playbook Ingestion<br/>(PDF -> chunk -> pgvector)"] --> B
  B --> F["3. Scheduled Jobs & Guardrail Tests<br/>(Hourly Publisher + Mon 08:00 Proof PDF)"]
  B <--> G["Next.js Studio Portal<br/>(Realtime + Approvals + Guardrails)"]
```

1. **Studio Pipeline:** Triggered by match-end webhook, Content Calendar sheet (every 5 min), or revise webhook. Upserts match, retrieves sponsor rules + playbook chunks, runs Researcher -> Writer (EN + Egyptian Arabic) -> Compliance Editor -> Validator (char limits, banned words, number grounding; max 2 rewrite rounds then human escalation) -> Designer Brief (IP/AI disclosure gate), saves to Supabase, and sends to Slack for approval.
2. **Slack Interactions:** Handles Approve / Request Changes / Reject buttons, records the reviewer's real name, and re-runs the pipeline with feedback on Request Changes.
3. **Scheduled Jobs and Guardrail Tests:** Hourly publisher (publishes only packages with a named human approval), weekly Sponsor Deliverables Proof PDF (Mondays 08:00), and the guardrail test webhook used by `/guardrails`.
4. **Slack Media Desk Agent:** Manager `@mentions` the bot in Slack; the agent invokes tools (match data, sponsor rules, playbook search, draft validator), drafts copy in-thread, and posts Approve / Request changes / Reject buttons in the same thread.
5. **Playbook Ingestion:** Upload PDF -> extract text -> chunk -> embed -> store in `pgvector` (run once per playbook update).

---

## 9. Verification Summary & Setup

### Verification Results Observed
- **`npm run typecheck` (`tsc --noEmit`):** Passed with **0 errors**.
- **`npm run lint` (`eslint`):** Passed with **0 errors**.
- **`npm run build` (`next build`):** Compiled cleanly with **0 errors** across all 22 app and API routes.
- **Browser Verification (`1280×800`):** Verified Dark mode, Light mode, and Arabic RTL (`dir="rtl"`) across Home (`/`), Overview (`/dashboard`), Approvals (`/approvals`), and Architecture (`/architecture`) with `240px` sidebar, `56px` topbar, `40px` assistant button, and `0` horizontal overflow.

### Quick Start
```bash
cd depi-final-project
cp .env.example .env.local   # Optional: add Supabase + n8n credentials (runs in Demo Data mode without them)
npm install
npm run dev                  # http://localhost:3000
```
