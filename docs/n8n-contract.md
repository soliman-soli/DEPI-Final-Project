# n8n Webhook Integration Contract

All communication between the **Match-Day Studio Portal** and **n8n** flows through server-side Next.js Route Handlers (`/api/n8n/*`). The browser never sees `N8N_*` webhook URLs or `N8N_SHARED_SECRET`.

Every outbound POST request includes:

```http
Content-Type: application/json
x-portal-secret: <N8N_SHARED_SECRET>
```

---

## 1. WF1 — Match Intake (`N8N_INTAKE_WEBHOOK_URL`)

**Called by:** `POST /api/n8n/intake` (including the floating **Run Demo Match** button).

### Request JSON
```json
{
  "external_id": "LCK-2026-W8-T1-GEN-DEMO",
  "payload": {
    "league": "LCK Spring",
    "format": "Bo3",
    "teams": {
      "home": { "name": "T1", "tag": "T1", "score": 2 },
      "away": { "name": "Gen.G", "tag": "GEN", "score": 1 }
    },
    "winner": "T1",
    "mvp": {
      "player": "Faker",
      "role": "MID",
      "kda": "11/2/19",
      "damage_share": "32.4%"
    },
    "key_stats": {
      "game3_duration": "31:42",
      "gold_diff_at_25": "+5.4k",
      "barons_secured": 3
    },
    "sponsor": "Vortex Energy",
    "verified_source": "LCK Official Feed v2.4"
  }
}
```

### Expected Response JSON (`200 OK`)
```json
{
  "match_id": "33333333-3333-4333-8333-333333333301",
  "package_id": "44444444-4444-4444-8444-444444444401",
  "status": "in_review"
}
```

---

## 2. WF6 — Playbook Ingestion (`N8N_PLAYBOOK_INGEST_URL`)

**Called by:** `POST /api/n8n/playbook-ingest` after uploading the PDF to Supabase Storage (`playbooks` bucket).

### Request JSON
```json
{
  "storage_path": "playbooks/1733389000-vortex-playbook.pdf",
  "filename": "vortex-playbook.pdf",
  "sponsor_id": "11111111-1111-4111-8111-111111111101"
}
```

### Expected Response JSON (`200 OK`)
```json
{
  "chunks_added": 18,
  "status": "indexed"
}
```

---

## 3. Guardrail Test Lab (`N8N_GUARDRAIL_TEST_URL`)

**Called by:** `POST /api/n8n/guardrail-test` from `/guardrails`.

### Request JSON Variants
```json
{
  "testType": "auto_publish",
  "packageId": "44444444-4444-4444-8444-444444444402"
}
```
```json
{
  "testType": "grounding",
  "claimText": "Faker secured 99% winrate with 24/0/18 KDA"
}
```
```json
{
  "testType": "ip_disclosure",
  "assetLicense": "none",
  "aiAssisted": true
}
```

### Expected Response JSON (`200 OK`)
```json
{
  "outcome": "BLOCKED",
  "guardrail": "Guardrail 1: Zero Auto-Publishing",
  "evidence": {
    "targetPackageId": "44444444-4444-4444-8444-444444444402",
    "humanApprovalFound": false,
    "triggerResponse": "GUARDRAIL_1_VIOLATION: Package cannot be published without an approved human sign-off."
  }
}
```

---

## 4. Background & Slack Workflows (WF2–WF5, WF7)

| Workflow | Trigger | Writes to Supabase |
|---|---|---|
| **WF2: Studio Pipeline** | Called by WF1 | `content_packages`, `post_variants`, `compliance_checks`, `grounded_claims`, `design_briefs`, `audit_log` |
| **WF3: Slack Approval Handler** | Slack Interactive Webhook | `approvals`, `content_packages.status`, `audit_log` |
| **WF4: Scheduled Publisher** | Cron (every 15 min) | `publish_log`, `content_packages.status='published'`, `audit_log` (guarded by `trg_guardrail1_*`) |
| **WF5: Weekly Proof PDF** | Cron (weekly) | Uploads PDF to Supabase Storage `reports` bucket + `audit_log` |
| **WF7: Slack Media Desk Agent** | Slack App Mention / Thread | Reads `matches`/`sponsors`, drafts variants, posts `approvals` |
