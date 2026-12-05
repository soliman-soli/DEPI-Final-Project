# n8n Webhook Integration Contract

All communication between the **Match-Day Studio Portal** and **n8n** flows through server-side Next.js Route Handlers (`/api/n8n/*`). Every outbound POST request includes `x-portal-secret` (`process.env.N8N_SHARED_SECRET`).

---

## 5 n8n Workflows

| Workflow | Triggers | Summary | Tables |
|---|---|---|---|
| **1. Studio Pipeline** | Match-end webhook, Content Calendar sheet (every 5 min), revise webhook | Match upsert, sponsor rules + playbook retrieval, Researcher, Writer (EN + Egyptian Arabic), Compliance Editor, Validator (char limits, banned words, number grounding; max 2 rewrite rounds then human escalation), Designer Brief with IP/AI disclosure gate, save, send to Slack for approval | `matches`, `content_packages`, `post_variants`, `compliance_checks`, `grounded_claims`, `design_briefs`, `audit_log` |
| **2. Slack Interactions** | Approve / Request Changes / Reject buttons | Records reviewer's real name; Request Changes re-runs the pipeline with feedback | `approvals`, `content_packages`, `audit_log` |
| **3. Scheduled Jobs and Guardrail Tests** | Hourly publisher, Mondays 08:00 proof PDF, guardrail test webhook | Hourly publisher publishes only packages with a named human approval; compiles weekly Sponsor Deliverables Proof PDF; powers the Guardrails page test webhook | `publish_log`, `sponsor_reports` |
| **4. Slack Media Desk Agent** | Manager @mentions bot | Uses tools (match data, sponsor rules, playbook search, draft validator), drafts in-thread, then Approve / Request changes / Reject buttons appear in the same thread | `matches`, `sponsors`, `approvals`, `audit_log` |
| **5. Playbook Ingestion** | Playbook upload webhook | Upload PDF -> extract text -> chunk -> embed -> store in pgvector (run once per playbook update) | `playbook_chunks`, `storage.playbooks` |

---

## Portal-Triggered Webhooks

- `POST /api/n8n/intake` -> `N8N_INTAKE_WEBHOOK_URL`
- `POST /api/n8n/playbook-ingest` -> `N8N_PLAYBOOK_INGEST_URL`
- `POST /api/n8n/guardrail-test` -> `N8N_GUARDRAIL_TEST_URL`
