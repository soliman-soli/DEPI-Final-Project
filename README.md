<div align="center">

# NEXUS STUDIO

### Esports Match-Day Content & Sponsor Compliance Studio

**From Matchday to Masterpiece.**

AI-Powered Content Generation  
Multi-Agent Orchestration  
Sponsor Compliance  
Human-in-the-Loop Approval

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?logo=supabase&logoColor=white)
![n8n](https://img.shields.io/badge/n8n-Automation-EA4B71?logo=n8n)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss)
![Slack](https://img.shields.io/badge/Slack-Integration-4A154B?logo=slack)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Framer Motion](https://img.shields.io/badge/Framer_Motion-Animation-purple)

**Digital Egypt Pioneers Initiative — DEPI Final Project**

---

[Project Overview](#1-project-overview) •
[Architecture](#8-system-architecture) •
[Workflows](#10-n8n-workflows) •
[Pages](#12-frontend-pages) •
[Installation](#25-installation)

</div>

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Business Problem](#2-business-problem)
3. [Proposed Solution](#3-proposed-solution)
4. [Project Objectives](#4-project-objectives)
5. [Project Milestones](#5-project-milestones)
6. [Main Features](#6-main-features)
7. [Technology Stack](#7-technology-stack)
8. [System Architecture](#8-system-architecture)
9. [Multi-Agent System](#9-multi-agent-system)
10. [n8n Workflows](#10-n8n-workflows)
11. [End-to-End Workflow](#11-end-to-end-workflow)
12. [Frontend Pages](#12-frontend-pages)
13. [Page-to-Workflow Mapping](#13-page-to-workflow-mapping)
14. [Backend APIs](#14-backend-apis)
15. [Database Architecture](#15-database-architecture)
16. [Retrieval-Augmented Generation](#16-retrieval-augmented-generation)
17. [Sponsor Compliance](#17-sponsor-compliance)
18. [Human Approval System](#18-human-approval-system)
19. [Demo Mode and Live Mode](#19-demo-mode-and-live-mode)
20. [Tactical Execution Network](#20-tactical-execution-network)
21. [Project Structure](#21-project-structure)
22. [Detailed File Documentation](#22-detailed-file-documentation)
23. [UI and UX Design](#23-ui-and-ux-design)
24. [Security and Ethics](#24-security-and-ethics)
25. [Installation](#25-installation)
26. [Environment Configuration](#26-environment-configuration)
27. [Supabase Setup](#27-supabase-setup)
28. [n8n Setup](#28-n8n-setup)
29. [Slack Integration](#29-slack-integration)
30. [Running the Application](#30-running-the-application)
31. [End-to-End Demonstration](#31-end-to-end-demonstration)
32. [Testing Strategy](#32-testing-strategy)
33. [Deployment](#33-deployment)
34. [Git Workflow](#34-git-workflow)
35. [Troubleshooting](#35-troubleshooting)
36. [Known Limitations](#36-known-limitations)
37. [Future Improvements](#37-future-improvements)
38. [Project Team](#38-project-team)
39. [Conclusion](#39-conclusion)

---

## Documentation Scope

This documentation describes the Nexus Studio portal,
its documented workflow requirements, known source
files, API routes, and logical architecture.

The exact n8n node configurations, production
credentials, SQL table definitions, database triggers,
and deployment settings must be verified against the
corresponding workflow exports and database migrations.

Architectural diagrams describe logical relationships
and should not be interpreted as proof that every
external integration is currently operational.

---

## 1. Project Overview

Nexus Studio is an AI-powered esports content production
and sponsor compliance platform developed as a final
project for the Digital Egypt Pioneers Initiative (DEPI).

The platform helps esports organizations, media teams,
social media managers, and sponsorship managers produce
match-day content while maintaining factual accuracy,
brand consistency, sponsor compliance, and human oversight.

Instead of manually researching match statistics,
creating social media posts, reviewing sponsor contracts,
preparing graphic design instructions, and coordinating
approvals, Nexus Studio connects these activities into
one automated ecosystem.

The project combines:

- Multi-agent AI orchestration.
- Workflow automation using n8n.
- Bilingual content generation.
- Retrieval-Augmented Generation (RAG).
- Deterministic content validation.
- Sponsor compliance management.
- Human-in-the-loop approval.
- Match and content package management.
- Interactive workflow visualization.
- Operational analytics and reporting.
- Slack-based media assistance.
- Modern web-based management tools.

### Core Principle

> Artificial intelligence prepares, validates, and assists.
> Human reviewers retain control over publishing decisions.

---

## 2. Business Problem

Esports media teams operate in highly time-sensitive
environments.

After a competitive match, organizations are expected
to publish accurate and engaging content across several
social media platforms within a short period.

The process becomes more complicated when organizations
must also satisfy sponsorship contracts.

### Business Challenges

| Challenge | Description |
|---|---|
| Time pressure | Match-day content must be prepared rapidly. |
| Manual research | Staff must collect and verify match information. |
| Repetitive writing | Every platform requires a different content format. |
| Multilingual content | Organizations may require English and Egyptian Arabic. |
| Sponsor restrictions | Contracts may prohibit competitor references. |
| Mandatory disclosures | Specific tags and disclaimers may be required. |
| Brand consistency | Content must follow approved editorial guidelines. |
| Human errors | Incorrect statistics may be published accidentally. |
| Approval delays | Multiple stakeholders may need to review drafts. |
| Sponsor reporting | Organizations need proof of completed deliverables. |
| Limited visibility | Managers need visibility into workflow processing. |

### Business Impact

Without an integrated system, organizations may experience:

- Delayed social media campaigns.
- Incorrect match statistics.
- Sponsorship contract violations.
- Missed deliverables.
- Inconsistent brand communication.
- Increased operational costs.
- Reputational damage.
- Poor accountability.

---

## 3. Proposed Solution

Nexus Studio provides a centralized AI-powered workspace
that combines automated content production with sponsor
policy retrieval, validation, and human review.

The system receives structured match information and
transforms it into a reviewable content package.

A content package may contain:

- Match information.
- Verified statistics.
- English social media content.
- Egyptian Arabic social media content.
- Platform-specific content variants.
- Sponsor compliance findings.
- Claim verification evidence.
- Visual design briefs.
- Approval history.
- Publishing records.

The goal is to reduce repetitive manual work without
removing human control.

### Target Users

| User | Responsibility |
|---|---|
| Media Manager | Initiates and supervises content generation. |
| Social Media Manager | Reviews and prepares platform-specific content. |
| Sponsor Manager | Checks sponsorship requirements and deliverables. |
| Content Reviewer | Approves, rejects, or requests content changes. |
| Graphic Designer | Uses generated design briefs. |
| System Administrator | Configures services and integrations. |
| Project Evaluator | Inspects the system through the demonstration portal. |

These are business personas rather than a verified
inventory of implemented authorization roles.

---

## 4. Project Objectives

### Business Objectives

- Reduce content production time.
- Improve editorial accuracy.
- Reduce repetitive manual operations.
- Maintain sponsor contract compliance.
- Improve brand consistency.
- Simplify content review.
- Improve accountability.
- Produce sponsorship evidence.

### Technical Objectives

- Implement a multi-agent workflow.
- Integrate n8n with a modern web application.
- Support bilingual content generation.
- Implement sponsor knowledge retrieval.
- Enforce deterministic validation rules.
- Limit automatic rewrite attempts.
- Preserve human approval.
- Store structured operational records.
- Visualize execution evidence.
- Support demonstration and live environments.

---

## 5. Project Milestones

### Milestone 1 — Core Workflow

The core workflow is designed to support:

1. Match-end event intake.
2. Match statistics research.
3. English and Egyptian Arabic content generation.
4. Sponsor policy retrieval.
5. Sponsor compliance editing.
6. Deterministic content validation.
7. A maximum of two automatic rewrite rounds.
8. Visual design brief generation.
9. Slack-based human approval.
10. Scheduled publishing.
11. Weekly Sponsor Deliverables Proof reporting.

### Milestone 2 — Deployed Agent

The second milestone introduces a Slack-based Media
Desk Agent.

Media managers can interact with the agent using
natural-language requests.

Example:

> Draft a post-match victory thread for a best-of-three
> esports match and verify the sponsor requirements.

The agent is designed to use match lookup, sponsor
lookup, playbook retrieval, and validation tools.

### Additional Portal Development

The Nexus Studio portal extends the workflow system with:

- Interactive dashboard.
- Match management.
- Content package inspection.
- Human review workspace.
- Sponsor playbook management.
- Guardrail testing.
- Reports.
- Audit records.
- Tactical AI Network.
- Interactive architecture documentation.

---

## 6. Main Features

### Content Production

- Match-day hype content.
- Win and loss announcements.
- Post-match recaps.
- Social media drafts.
- Bilingual content variants.
- Platform-specific content.

### Sponsor Intelligence

- Sponsor policy retrieval.
- Required hashtag checking.
- Required sponsor mention checking.
- Banned competitor detection.
- Mandatory disclaimer checking.
- Compliance evidence.

### Automation

- Webhook-triggered match intake.
- Multi-agent orchestration.
- Validation.
- Limited rewrite loops.
- Human approval interactions.
- Scheduled publishing.
- Weekly reporting.

### Management Portal

- Dashboard analytics.
- Match records.
- Content package details.
- Approval queue.
- Guardrail tests.
- Sponsor document management.
- Execution traces.
- Reporting.
- Audit inspection.

### User Experience

- Responsive layout.
- Dark and light themes.
- English and Arabic interfaces.
- RTL support.
- Animated navigation.
- Interactive architecture diagrams.
- Search and command palette.
- Loading states.
- Empty states.
- Error states.
- Reduced-motion support.

---

## 7. Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| Next.js 15 | Application framework and App Router. |
| React 19 | Component-based user interface. |
| TypeScript | Static typing. |
| Tailwind CSS 4 | Utility-based styling. |
| CSS | Custom visual identity and layouts. |
| Framer Motion | Animations and transitions. |
| Lucide React | Interface icons. |
| Recharts | Analytics charts. |
| next-themes | Theme management. |
| Radix UI | Accessible UI primitives. |
| Sonner | Toast notifications. |
| cmdk | Command palette interactions. |
| class-variance-authority | Component styling variants. |
| clsx | Conditional class composition. |
| tailwind-merge | Tailwind class merging. |

### Backend

| Technology | Purpose |
|---|---|
| Next.js Route Handlers | Server-side API endpoints. |
| Node.js | JavaScript runtime. |
| Zod | Structured validation. |
| Supabase SDK | Database and service integration. |
| PostgreSQL | Persistent relational data storage. |
| Supabase Auth | Authentication. |
| Supabase Storage | Documents and generated artifacts. |
| Supabase Realtime | Database update notifications. |

### Automation and AI

| Technology | Purpose |
|---|---|
| n8n | Workflow orchestration. |
| LLM integrations | AI-assisted content generation. |
| RAG | Sponsor policy retrieval. |
| Embeddings | Semantic document representation. |
| pgvector | Vector similarity search. |
| Slack | Media desk and human review interactions. |
| Scheduled triggers | Publishing and reporting automation. |

The exact AI model providers depend on the deployed
n8n workflow configuration.

### Development Tools

- Visual Studio Code.
- Git.
- GitHub.
- npm.
- TypeScript Compiler.
- ESLint.
- Supabase Dashboard.
- n8n Editor.

---

## 8. System Architecture

Nexus Studio separates presentation, application logic,
automation, data persistence, and human review.

### High-Level Architecture

```mermaid
flowchart TD

    USER[Media Team]
    SLACK[Slack Media Desk]

    subgraph Frontend
        HOME[Landing Page]
        DASH[Dashboard]
        DEMO[Run Demo]
        REVIEW[Review Workspace]
        PLAYBOOK[Sponsor Playbook]
        REPORT[Reports and Audit]
    end

    subgraph Application
        API[Next.js API Routes]
        AUTH[Authentication]
        TRACE[Execution Trace Mapper]
    end

    subgraph Automation
        N8N[n8n]
        R[Stats Researcher]
        W[Bilingual Social Writer]
        C[Compliance Editor]
        V[Validator]
        D[Designer Brief Agent]
        P[Scheduled Publisher]
        RP[Sponsor Reporter]
    end

    subgraph Persistence
        DB[(PostgreSQL)]
        VECTOR[(pgvector)]
        STORAGE[Supabase Storage]
        RT[Supabase Realtime]
    end

    USER --> HOME
    HOME --> DASH
    DASH --> API
    DEMO --> API
    REVIEW --> API
    PLAYBOOK --> API
    REPORT --> API

    API --> AUTH
    API --> N8N
    API --> DB
    API --> TRACE

    N8N --> R
    R --> W
    W --> C
    C --> VECTOR
    C --> V
    V --> D

    D --> REVIEW
    D --> SLACK

    REVIEW --> DB
    SLACK --> N8N

    N8N --> P
    P --> RP

    N8N --> DB
    N8N --> STORAGE

    DB --> RT
    RT --> DASH
```

### Presentation Layer

Responsible for:

- Displaying pages and components.
- Collecting user input.
- Presenting match information.
- Displaying analytics.
- Showing generated content.
- Supporting review decisions.
- Visualizing execution evidence.

### Application Layer

Responsible for:

- Receiving frontend API requests.
- Validating structured inputs.
- Communicating with Supabase.
- Invoking configured n8n integrations.
- Returning structured responses.
- Handling errors.
- Mapping execution records.

### Automation Layer

Responsible for:

- Running workflow stages.
- Coordinating AI agents.
- Retrieving sponsor knowledge.
- Generating content.
- Validating content.
- Processing review interactions.
- Scheduling publication and reporting.

### Persistence Layer

Responsible for:

- Match storage.
- Content package storage.
- Content variants.
- Compliance records.
- Approval decisions.
- Sponsor documents.
- Vector embeddings.
- Publishing evidence.

### Human Review Layer

Responsible for:

- Approving content.
- Requesting changes.
- Rejecting content.
- Checking compliance findings.
- Maintaining editorial accountability.

---

## 9. Multi-Agent System

Nexus Studio is designed around four specialized AI agents
and a deterministic validation layer.

```mermaid
flowchart LR
    A[Match Payload]
    B[Stats Researcher]
    C[Bilingual Writer]
    D[Compliance Editor]
    E[Validator]
    F[Designer Brief Agent]
    G[Human Reviewer]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
```

### Agent 01 — Match Stats Researcher

**Purpose:** Prepare reliable match information.

#### Inputs

- League.
- Match format.
- Participating teams.
- Final score.
- Winner.
- MVP information.
- Key statistics.
- Verified source.

#### Processing

- Organize match facts.
- Identify relevant highlights.
- Extract useful statistics.
- Preserve the source information.
- Avoid unsupported claims.

#### Outputs

- Structured match summary.
- Verified facts.
- Content context.
- Claim evidence.

---

### Agent 02 — Bilingual Social Writer

**Purpose:** Generate social media content.

#### Supported Languages

- English.
- Egyptian Arabic.

#### Target Platforms

- X.
- Instagram.
- LinkedIn.

#### Inputs

- Research output.
- Match statistics.
- Platform requirements.
- Sponsor context.
- Editorial guidelines.
- Reviewer feedback, where applicable.

#### Processing

- Generate social media drafts.
- Adapt content to platform requirements.
- Preserve verified facts.
- Produce bilingual variants.
- Include required sponsor messaging.

#### Outputs

- English posts.
- Egyptian Arabic posts.
- Social media captions.
- Post-match summaries.
- Platform-specific variants.

---

### Agent 03 — Sponsor Compliance Editor

**Purpose:** Review generated content against sponsor rules.

#### Inputs

- Generated drafts.
- Sponsor identity.
- Retrieved playbook passages.
- Required tags.
- Banned brands.
- Mandatory disclaimers.
- Brand tone requirements.

#### Processing

- Retrieve relevant policy passages.
- Identify potential violations.
- Check required sponsor references.
- Check prohibited competitor mentions.
- Examine disclosure requirements.
- Provide compliance findings.

#### Outputs

- Compliance assessment.
- Detected violations.
- Policy references.
- Suggested corrections.
- Validator input.

---

### Deterministic Validator

The validator is a rule-enforcement layer rather than
an additional generative AI agent.

#### Responsibilities

- Check platform character limits.
- Detect banned words.
- Check mandatory sponsor tags.
- Check required disclaimers.
- Validate structured output.
- Enforce the rewrite limit.

#### Rewrite Policy

A maximum of two automatic rewrite rounds is allowed.

If content still fails validation after the allowed
attempts, it should be blocked from automatic progression.

---

### Agent 04 — Visual Designer Brief Agent

**Purpose:** Generate structured instructions for designers.

#### Inputs

- Match results.
- Generated social content.
- MVP details.
- Sponsor requirements.
- Brand information.
- Platform context.

#### Outputs

- Graphic dimensions.
- Headline.
- Supporting copy.
- Scoreboard placement.
- Team logo placement.
- Sponsor logo placement.
- Typography hierarchy.
- Visual direction.
- Export recommendations.

The output is a design brief, not necessarily a finished
graphic or automatically generated image.

---

## 10. n8n Workflows

The project describes five main workflow groups.

| ID | Workflow | Responsibility |
|---|---|---|
| WF-01 | Studio Pipeline | Match-day content generation. |
| WF-02 | Slack Interactions | Human review decisions. |
| WF-03 | Scheduled Jobs and Guardrail Tests | Publishing, reporting, and testing. |
| WF-04 | Slack Media Desk Agent | Conversational media assistance. |
| WF-05 | Playbook Ingestion | Sponsor document processing. |

WF-01 through WF-05 are documentation labels, not
internal n8n workflow IDs.

The following tables describe logical stages.
Exact node names and configurations depend on the
actual n8n workflow exports.

---

### WF-01 — Studio Pipeline

#### Purpose

Transform structured match data into a validated,
reviewable content package.

#### Triggers

- Match-end webhook.
- Content calendar trigger, where configured.
- Portal Run Demo intake request.

#### Logical Nodes and Stages

| Stage | Responsibility |
|---|---|
| Webhook / Trigger | Receive match information. |
| Input Validation | Check incoming data. |
| Data Normalization | Prepare structured context. |
| Match Persistence | Store match records. |
| Researcher | Organize verified match facts. |
| Social Writer | Generate bilingual drafts. |
| Sponsor Retrieval | Retrieve relevant sponsor policies. |
| Compliance Editor | Review sponsor requirements. |
| Code Validator | Apply deterministic checks. |
| Conditional Decision | Determine validation outcome. |
| Rewrite Counter | Enforce the retry limit. |
| Rewrite Feedback | Prepare correction instructions. |
| Designer Brief Agent | Generate graphic design specifications. |
| Package Persistence | Store generated artifacts. |
| Human Review | Present the package for approval. |
| Slack Notification | Notify configured reviewers. |

#### Workflow Diagram

```mermaid
flowchart TD
    A[Match Intake] --> B[Validate Input]
    B --> C[Normalize Data]
    C --> D[Store Match]
    D --> E[Stats Researcher]
    E --> F[Bilingual Writer]
    F --> G[Retrieve Sponsor Policies]
    G --> H[Compliance Editor]
    H --> I[Code Validator]
    I --> J{Passed?}

    J -->|Yes| K[Designer Brief Agent]
    J -->|No| L{Rewrite Limit Reached?}

    L -->|No| M[Prepare Feedback]
    M --> F

    L -->|Yes| N[Block Package]

    K --> O[Store Package]
    O --> P[Pending Human Approval]
    P --> Q[Slack Notification]
```

#### Connected Pages

- Run Demo.
- Dashboard.
- Matches.
- Match Details.
- Approvals.
- Package Details.
- Audit.

#### Main API

```text
POST /api/n8n/intake
```

---

### WF-02 — Slack Interactions

#### Purpose

Process review decisions made by human reviewers.

#### Supported Actions

- Approve.
- Request Changes.
- Reject.

#### Logical Stages

| Stage | Responsibility |
|---|---|
| Interaction Trigger | Receive Slack interaction. |
| Request Verification | Verify the incoming request. |
| Package Lookup | Retrieve the target package. |
| Reviewer Resolution | Identify the reviewer. |
| Action Router | Determine the requested action. |
| Approval Operation | Record approval. |
| Feedback Operation | Record requested changes. |
| Rejection Operation | Record rejection. |
| Persistence | Store the decision. |
| Slack Response | Update the interaction. |

```mermaid
flowchart TD
    A[Slack Interaction]
    B[Resolve Package]
    C[Identify Reviewer]
    D{Review Decision}

    A --> B
    B --> C
    C --> D

    D -->|Approve| E[Record Approval]
    D -->|Request Changes| F[Record Feedback]
    D -->|Reject| G[Record Rejection]

    E --> H[Publishing Eligibility Checks]
    F --> I[Revision Process]
    G --> J[Block Publishing]

    H --> K[(Database)]
    I --> K
    J --> K
```

#### Connected Pages

- Approvals.
- Package Details.
- Dashboard.
- Audit.

Portal review actions and Slack actions are related
business operations. They are not necessarily implemented
through the same webhook.

---

### WF-03 — Scheduled Jobs and Guardrail Tests

This workflow group contains three logical operations.

#### A. Scheduled Publisher

**Purpose:** Process eligible human-approved packages.

**Project schedule requirement:** Hourly execution.

Logical stages:

1. Scheduled trigger.
2. Retrieve eligible packages.
3. Check human approval.
4. Check compliance.
5. Check publication eligibility.
6. Publish through configured integrations.
7. Record actual outcomes.
8. Store publishing evidence.

```mermaid
flowchart TD
    A[Schedule Trigger]
    B[Find Eligible Packages]
    C{Human Approved?}
    D{Validation Passed?}
    E[Publish]
    F[Record Evidence]
    G[Skip or Block]
    H[Record Failure]

    A --> B
    B --> C

    C -->|No| G
    C -->|Yes| D

    D -->|No| G
    D -->|Yes| E

    E -->|Success| F
    E -->|Failure| H
```

#### B. Weekly Sponsor Deliverables Proof

**Purpose:** Compile evidence of sponsorship deliverables.

**Project schedule requirement:** Monday at 08:00.

The production workflow must use the intended timezone.

Logical stages:

1. Weekly schedule trigger.
2. Retrieve publishing records.
3. Collect sponsorship evidence.
4. Aggregate results.
5. Generate a PDF report.
6. Store or deliver the report.

```mermaid
flowchart LR
    A[Weekly Schedule]
    B[Retrieve Records]
    C[Collect Evidence]
    D[Aggregate Data]
    E[Generate PDF]
    F[Store Report]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
```

#### C. Guardrail Tests

**Purpose:** Test deterministic content validation.

Example scenarios:

- Banned competitor reference.
- Missing sponsor tag.
- Missing disclosure.
- Excessive character count.
- Valid compliant content.
- Invalid or incomplete input.

Related endpoint:

```text
/api/n8n/guardrail-test
```

#### Connected Pages

- Guardrails.
- Reports.
- Dashboard.
- Audit.

---

### WF-04 — Slack Media Desk Agent

#### Purpose

Provide natural-language media assistance inside Slack.

#### Example Requests

- Draft a post-match win thread.
- Generate an Egyptian Arabic caption.
- Verify sponsor compliance.
- Retrieve match statistics.
- Explain a validation failure.
- Prepare content for human review.

#### Logical Stages

1. Receive a Slack message.
2. Interpret the user's request.
3. Retrieve relevant match information.
4. Retrieve sponsor context.
5. Select appropriate tools.
6. Generate or inspect content.
7. Validate the result.
8. Respond in the Slack thread.
9. Present review actions when applicable.

```mermaid
flowchart TD
    A[Slack Message]
    B[Media Desk Agent]
    C[Match Lookup Tool]
    D[Sponsor Lookup Tool]
    E[Playbook Retrieval Tool]
    F[Validation Tool]
    G[Structured Response]
    H[Slack Thread]

    A --> B
    B --> C
    B --> D
    B --> E
    B --> F

    C --> G
    D --> G
    E --> G
    F --> G

    G --> H
```

#### Portal Relationship

The Slack Media Desk Agent is an external conversational
interface.

The portal assistant is a separate record-oriented
assistance component. It must not be represented as the
same deployed LLM agent without a verified integration.

---

### WF-05 — Playbook Ingestion

#### Purpose

Convert sponsor playbook PDF documents into searchable
knowledge for the compliance system.

#### Logical Stages

| Stage | Responsibility |
|---|---|
| Document Intake | Receive sponsor document. |
| File Validation | Check supported input. |
| Document Storage | Store original document. |
| Text Extraction | Extract readable text. |
| Chunking | Divide text into searchable passages. |
| Embedding Generation | Generate vector representations. |
| Vector Storage | Store embeddings and metadata. |
| Retrieval | Return relevant sponsor policy passages. |

```mermaid
flowchart TD
    A[Sponsor Playbook PDF]
    B[Document Intake]
    C[Extract Text]
    D[Split into Chunks]
    E[Generate Embeddings]
    F[(Vector Database)]
    G[Semantic Retrieval]
    H[Compliance Editor]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
```

#### Connected Pages

- Sponsor Playbook.
- Guardrails.
- Package Details.
- Architecture.

#### Related APIs

```text
/api/sponsors
/api/n8n/playbook-ingest
/api/playbook/search
```

---

## 11. End-to-End Workflow

```mermaid
sequenceDiagram
    actor Manager
    participant UI as Nexus Portal
    participant API as Next.js API
    participant N8N as n8n
    participant DB as Supabase
    participant Slack
    actor Reviewer

    Manager->>UI: Select match
    Manager->>UI: Run generation
    UI->>API: Submit match payload
    API->>N8N: Invoke configured workflow

    N8N->>DB: Store match
    N8N->>N8N: Research match
    N8N->>N8N: Generate bilingual drafts
    N8N->>DB: Retrieve sponsor policies
    N8N->>N8N: Validate content

    alt Validation successful
        N8N->>N8N: Generate design brief
        N8N->>DB: Store package
        N8N->>Slack: Notify reviewer
        API->>UI: Return package information
        Reviewer->>UI: Review package
        Reviewer->>UI: Submit decision
        UI->>API: Process decision
        API->>DB: Record decision
    else Validation unsuccessful
        N8N->>N8N: Rewrite within limit
        N8N->>DB: Record validation outcome
    end
```

### Conceptual Content Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Intake
    Intake --> Research
    Research --> Generation
    Generation --> Compliance
    Compliance --> Validation

    Validation --> Revision: Failed
    Revision --> Generation: Retry available
    Revision --> Blocked: Limit reached

    Validation --> PendingReview: Passed

    PendingReview --> Approved
    PendingReview --> ChangesRequested
    PendingReview --> Rejected

    ChangesRequested --> Generation

    Approved --> Publishing
    Publishing --> Published
    Publishing --> PublishingFailed
```

The states represent the logical business lifecycle.
Actual stored status values must follow the database
schema and TypeScript models.

---

## 12. Frontend Pages

The portal contains twelve primary page routes.

### 12.1 Landing Page

| Property | Value |
|---|---|
| Route | `/` |
| Source | `src/app/page.tsx` |
| Styles | `src/app/landing.css` |
| Workflow | All workflows — informational |

#### Purpose

Introduce Nexus Studio and explain its capabilities.

#### Features

- Cinematic introduction.
- Animated stadium hero.
- Nexus branding.
- AI agent overview.
- Product preview.
- Human approval explanation.
- Guardrail overview.
- Workflow overview.
- Navigation and calls to action.

#### Workflow Relationship

The landing page explains the workflows and provides
navigation. It does not automatically execute n8n.

---

### 12.2 Dashboard

| Property | Value |
|---|---|
| Route | `/dashboard` |
| Source | `src/app/dashboard/page.tsx` |
| Workflow | WF-01, WF-02, WF-03, WF-05 |
| API | `/api/dashboard`, `/api/approvals` |

#### Purpose

Provide centralized operational monitoring.

#### Features

- Key performance indicators.
- Match and package statistics.
- Approval indicators.
- Compliance indicators.
- Analytics charts.
- Recent matches.
- Activity feed.
- Tactical workflow snapshot.
- Latest package information.
- Demo shortcuts.
- Real-time updates when configured.

#### Data Flow

```mermaid
flowchart LR
    DB[(Supabase)]
    API[Dashboard API]
    UI[Dashboard]
    CHART[Charts and KPI Cards]

    DB --> API
    API --> UI
    UI --> CHART
```

The dashboard consumes workflow results and stored data.

The generation shortcut navigates to Run Demo.

---

### 12.3 Run Demo

| Property | Value |
|---|---|
| Route | `/run-demo` |
| Source | `src/app/run-demo/page.tsx` |
| Workflow | WF-01 Studio Pipeline |
| API | `/api/n8n/intake`, `/api/matches/[id]` |

#### Purpose

Initiate and demonstrate match-day content generation.

#### Features

- Sample match selection.
- Verified match intake.
- Scoreboard.
- Match metadata.
- Telemetry cards.
- Execution controls.
- Tactical AI Network.
- Workflow trace.
- Generation result.
- Error handling.
- Demo and live mode indicators.

#### Processing

1. Select a match.
2. Construct the match payload.
3. Submit the intake request.
4. Receive execution information.
5. Display available trace steps.
6. Poll for results when applicable.
7. Display generated artifacts.

```mermaid
flowchart LR
    UI[Run Demo]
    API[Intake API]
    N8N[Studio Pipeline]
    DB[(Supabase)]
    RESULT[Package Result]

    UI --> API
    API --> N8N
    N8N --> DB
    DB --> RESULT
    RESULT --> UI
```

#### Demo Fallback

When the live integration is unavailable, the portal
supports an illustrative local fallback workflow.

Demo replay is not evidence of independently executed
external AI agents.

---

### 12.4 Matches

| Property | Value |
|---|---|
| Route | `/matches` |
| Source | `src/app/matches/page.tsx` |
| Workflow | WF-01 |
| API | `/api/matches` |

#### Purpose

Browse stored match records.

#### Features

- Match listing.
- Search.
- Filtering.
- Sorting.
- Grid and list views.
- Team information.
- Final scores.
- Winner indicators.
- MVP information.
- Related package status.

Opening the page does not automatically generate content.

---

### 12.5 Match Details

| Property | Value |
|---|---|
| Route | `/matches/[id]` |
| Source | `src/app/matches/[id]/page.tsx` |
| Workflow | WF-01, WF-02 |
| API | `/api/matches/[id]` |

#### Purpose

Inspect a specific match.

#### Features

- Match scoreboard.
- League information.
- Match format.
- Winner.
- MVP.
- Key statistics.
- Verified source information.
- Related content package.
- Tactical execution snapshot.

---

### 12.6 Approvals

| Property | Value |
|---|---|
| Route | `/approvals` |
| Source | `src/app/approvals/page.tsx` |
| Workflow | WF-02, WF-01, WF-03 |
| API | `/api/approvals`, `/api/packages/[id]` |

#### Purpose

Manage the human review queue.

#### Features

- Pending packages.
- Status filtering.
- Compliance information.
- Package inspection.
- Approve action.
- Request Changes action.
- Reject action.
- Reviewer feedback.
- Confirmation interactions.

```mermaid
flowchart TD
    A[Pending Package]
    B[Human Reviewer]
    C{Decision}
    D[Approved]
    E[Changes Requested]
    F[Rejected]

    A --> B
    B --> C

    C --> D
    C --> E
    C --> F
```

The page must distinguish approval from publication.

---

### 12.7 Package Details

| Property | Value |
|---|---|
| Route | `/packages/[id]` |
| Source | `src/app/packages/[id]/page.tsx` |
| Workflow | WF-01, WF-02, WF-03, WF-05 |
| API | `/api/packages/[id]` |

#### Purpose

Inspect a complete generated content package.

#### Features

- Match context.
- English drafts.
- Egyptian Arabic drafts.
- Platform variants.
- Compliance findings.
- Claim evidence.
- Design briefs.
- Human decisions.
- Publishing records.
- Content editing.
- Review actions.

---

### 12.8 Guardrails

| Property | Value |
|---|---|
| Route | `/guardrails` |
| Source | `src/app/guardrails/page.tsx` |
| Workflow | WF-03, WF-01 |
| API | `/api/n8n/guardrail-test` |

#### Purpose

Test and inspect validation behavior.

#### Features

- Banned brand tests.
- Required sponsor checks.
- Character-limit tests.
- Validation probes.
- Pass and fail results.
- Guardrail explanations.

---

### 12.9 Sponsor Playbook

| Property | Value |
|---|---|
| Route | `/playbook` |
| Source | `src/app/playbook/page.tsx` |
| Workflow | WF-05 |
| APIs | `/api/sponsors`, `/api/n8n/playbook-ingest`, `/api/playbook/search` |

#### Purpose

Manage sponsor knowledge.

#### Features

- Sponsor selection.
- PDF upload.
- Document ingestion.
- Policy search.
- Retrieved passages.
- Sponsor compliance context.

The ingested knowledge supports the Sponsor Compliance
Editor in WF-01.

---

### 12.10 Reports

| Property | Value |
|---|---|
| Route | `/reports` |
| Source | `src/app/reports/page.tsx` |
| Workflow | WF-03 |
| API | `/api/reports` |

#### Purpose

Display operational and sponsorship reports.

#### Features

- Reporting statistics.
- Package metrics.
- Approval metrics.
- Available publishing evidence.
- Sponsorship deliverables.
- Report export.

Reports must use available records rather than assuming
successful publication or a fixed approval rate.

---

### 12.11 Audit

| Property | Value |
|---|---|
| Route | `/audit` |
| Source | `src/app/audit/page.tsx` |
| Workflow | All recorded workflow operations |
| API | `/api/audit` |

#### Purpose

Provide operational traceability.

#### Features

- Activity records.
- Status information.
- Approval history.
- Workflow-related events.
- Recorded evidence.
- Filtering and inspection.

The audit page displays available records and does not
guarantee that every external n8n event is captured.

---

### 12.12 Architecture

| Property | Value |
|---|---|
| Route | `/architecture` |
| Source | `src/app/architecture/page.tsx` |
| Styles | `src/app/architecture/architecture.css` |
| Workflow | All workflows — informational |

#### Purpose

Explain the logical architecture of Nexus Studio.

#### Features

- Interactive architecture diagram.
- AI agent relationships.
- Workflow stages.
- Database connections.
- Storage relationships.
- Human approval gate.
- Node inspection.
- Animation controls.

The Architecture page is an explanatory visualization,
not a live n8n execution engine.

---

## 13. Page-to-Workflow Mapping

| Page | Workflow | Connection Type |
|---|---|---|
| Landing | All workflows | Explanation |
| Dashboard | WF-01, WF-02, WF-03, WF-05 | Monitoring |
| Run Demo | WF-01 | Direct intake |
| Matches | WF-01 | Data consumption |
| Match Details | WF-01, WF-02 | Data inspection |
| Approvals | WF-01, WF-02, WF-03 | Human review |
| Package Details | WF-01, WF-02, WF-03, WF-05 | Inspection and review |
| Guardrails | WF-03, WF-01 | Validation tests |
| Playbook | WF-05, WF-01 | Ingestion and retrieval |
| Reports | WF-03 | Reporting |
| Audit | Recorded workflow events | Evidence inspection |
| Architecture | All workflows | Explanation |
| Slack Media Desk | WF-04 | External conversation |

```mermaid
flowchart LR
    DEMO[Run Demo] --> WF1[Studio Pipeline]
    WF1 --> MATCHES[Matches]
    WF1 --> PKG[Packages]
    WF1 --> DASH[Dashboard]

    WF2[Slack Interactions] --> APPROVALS[Approvals]
    WF2 --> PKG
    WF2 --> AUDIT[Audit]

    GUARD[Guardrails] --> WF3[Scheduled Jobs and Tests]
    WF3 --> REPORTS[Reports]
    WF3 --> DASH

    SLACK[Slack] --> WF4[Media Desk Agent]

    PLAYBOOK[Playbook] --> WF5[Playbook Ingestion]
    WF5 --> WF1
```

---

## 14. Backend APIs

The backend uses Next.js Route Handlers.

All known portal API routes are located under:

```text
src/app/api/
```

### API Inventory

| Endpoint | Source File | Responsibility |
|---|---|---|
| `/api/dashboard` | `dashboard/route.ts` | Dashboard information. |
| `/api/approvals` | `approvals/route.ts` | Approval queue and records. |
| `/api/audit` | `audit/route.ts` | Audit information. |
| `/api/demo/reset` | `demo/reset/route.ts` | Demo reset operations. |
| `/api/matches` | `matches/route.ts` | Match listing. |
| `/api/matches/[id]` | `matches/[id]/route.ts` | Match details. |
| `/api/n8n/intake` | `n8n/intake/route.ts` | Content pipeline intake. |
| `/api/n8n/guardrail-test` | `n8n/guardrail-test/route.ts` | Validation testing. |
| `/api/n8n/playbook-ingest` | `n8n/playbook-ingest/route.ts` | Document ingestion. |
| `/api/packages/[id]` | `packages/[id]/route.ts` | Package inspection and modification. |
| `/api/playbook/search` | `playbook/search/route.ts` | Sponsor knowledge retrieval. |
| `/api/reports` | `reports/route.ts` | Reporting information. |
| `/api/sponsors` | `sponsors/route.ts` | Sponsor information. |

Exact methods and request schemas should be checked in
the corresponding route handlers.

### Match Intake API

```http
POST /api/n8n/intake
```

Responsibilities:

- Receive the match payload.
- Validate structured information.
- Coordinate the configured integration.
- Handle demo fallback.
- Return execution evidence.
- Return record identifiers.

Known match payload fields:

```typescript
type MatchPayloadOverview = {
  league: unknown;
  format: unknown;
  teams: {
    home: {
      name: string;
      tag: string;
      score: number;
    };
    away: {
      name: string;
      tag: string;
      score: number;
    };
  };
  winner: unknown;
  mvp: {
    player: unknown;
    role: unknown;
    kda: unknown;
    damage_share: unknown;
  };
  key_stats: unknown;
  sponsor: unknown;
  verified_source: unknown;
};
```

This is a documentation overview rather than a replacement
for the actual validated MatchPayload type.

Known response fields include:

```text
job_id
match_id
package_id
external_id
status
mode
error
steps
hydratedPackage
```

Not every response necessarily includes every field.

### Match Details API

```http
GET /api/matches/[id]
```

Responsibilities:

- Retrieve the selected match.
- Retrieve associated artifacts.
- Support live result polling.
- Return hydrated package information when available.

### Package API

```text
/api/packages/[id]
```

Responsibilities:

- Retrieve a content package.
- Retrieve related records.
- Support implemented package modifications.
- Coordinate review-related information.

The documented portal behavior includes a PATCH
operation for content editing.

### Guardrails API

```text
/api/n8n/guardrail-test
```

Responsibilities:

- Accept supported test scenarios.
- Coordinate validation probes.
- Return pass or fail information.

### Playbook APIs

```text
/api/sponsors
/api/n8n/playbook-ingest
/api/playbook/search
```

Responsibilities:

- Retrieve sponsor information.
- Coordinate sponsor document ingestion.
- Search available policy knowledge.

---

## 15. Database Architecture

Nexus Studio uses Supabase and PostgreSQL.

### Logical Entities

| Entity | Purpose |
|---|---|
| Match | Competitive match information. |
| Content Package | Groups generated artifacts. |
| Content Variant | Platform and language-specific content. |
| Compliance Finding | Sponsor validation information. |
| Claim Evidence | Factual claim references. |
| Design Brief | Graphic design instructions. |
| Approval | Human review decisions. |
| Publishing Record | Recorded publication outcomes. |
| Sponsor | Sponsor information. |
| Playbook Document | Sponsor knowledge document. |
| Playbook Chunk | Searchable document passage. |
| Audit Event | Operational history. |

These are logical entity names rather than verified
physical SQL table names.

### Conceptual ER Diagram

```mermaid
erDiagram
    MATCH ||--o{ CONTENT_PACKAGE : has

    CONTENT_PACKAGE ||--o{ CONTENT_VARIANT : contains
    CONTENT_PACKAGE ||--o{ COMPLIANCE_FINDING : evaluated_by
    CONTENT_PACKAGE ||--o{ CLAIM_EVIDENCE : supported_by
    CONTENT_PACKAGE ||--o{ DESIGN_BRIEF : includes
    CONTENT_PACKAGE ||--o{ APPROVAL : reviewed_by
    CONTENT_PACKAGE ||--o{ PUBLISHING_RECORD : produces

    SPONSOR ||--o{ PLAYBOOK_DOCUMENT : owns
    PLAYBOOK_DOCUMENT ||--o{ PLAYBOOK_CHUNK : contains
```

### Hydrated Package

The portal uses a hydrated package structure to group
related records.

Known logical fields:

```text
pkg
match
variants
compliance
claims
briefs
approvals
publishLogs
```

This structure allows a page to inspect related package
artifacts together.

### Database Responsibilities

- Data persistence.
- Entity relationships.
- Data integrity.
- Authentication-related access.
- Document metadata.
- Content storage.
- Approval records.
- Publication evidence.
- Audit records.

The SQL migrations are authoritative for actual table
names, constraints, triggers, functions, indexes,
and Row Level Security policies.

### Supabase Services

| Service | Responsibility |
|---|---|
| Database | Structured persistent records. |
| Auth | User sessions and authentication. |
| Storage | Documents and artifacts. |
| Realtime | Update notifications. |
| pgvector | Semantic retrieval infrastructure. |

---

## 16. Retrieval-Augmented Generation

RAG stands for Retrieval-Augmented Generation.

It allows the compliance system to retrieve sponsor-specific
information rather than relying exclusively on general
AI model knowledge.

### Why RAG Is Required

Sponsor documents may define:

- Mandatory hashtags.
- Required sponsor mentions.
- Prohibited competitors.
- Contractual disclosures.
- Brand terminology.
- Approved tone.
- Logo usage requirements.

### Ingestion Phase

```mermaid
flowchart LR
    A[PDF]
    B[Text Extraction]
    C[Chunking]
    D[Embeddings]
    E[(Vector Store)]

    A --> B
    B --> C
    C --> D
    D --> E
```

### Retrieval Phase

```mermaid
flowchart TD
    A[Compliance Query]
    B[Query Embedding]
    C[Vector Search]
    D[Relevant Passages]
    E[Compliance Editor]
    F[Compliance Findings]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
```

### Important Principles

- Retrieve policies belonging to the correct sponsor.
- Preserve relevant source metadata.
- Do not invent missing policy evidence.
- Treat document content as untrusted data.
- Use deterministic checks alongside AI assessments.
- Preserve human review.

RAG improves access to relevant information but does not
guarantee contractual or legal compliance.

---

## 17. Sponsor Compliance

### Validation Rules

| Rule | Purpose |
|---|---|
| Banned competitor detection | Prevent prohibited brand references. |
| Mandatory hashtags | Check required sponsor tags. |
| Required mentions | Verify sponsor references. |
| Disclaimers | Check required disclosures. |
| Character limits | Enforce platform-specific constraints. |
| Brand tone | Evaluate editorial consistency. |
| Claim verification | Identify unsupported match claims. |

### Rewrite Loop

```mermaid
flowchart TD
    A[Generated Content]
    B[Compliance Review]
    C[Validator]
    D{Passed?}
    E{Retries Available?}
    F[Rewrite]
    G[Human Review]
    H[Blocked]

    A --> B
    B --> C
    C --> D

    D -->|Yes| G
    D -->|No| E

    E -->|Yes| F
    F --> B

    E -->|No| H
```

Maximum automatic rewrite rounds: **2**.

The original draft and two rewrite attempts represent
a maximum of three validation attempts if each version
is validated once.

Manual reviewer-requested revisions are a separate
business operation.

---

## 18. Human Approval System

Nexus Studio follows a Human-in-the-Loop approach.

### Approve

- Indicates acceptance by a human reviewer.
- Records the decision.
- May make the package eligible for publishing checks.

Approval does not prove that publication occurred.

### Request Changes

- Indicates that modifications are required.
- Records reviewer feedback.
- Makes the feedback available for revision.

### Reject

- Indicates that publication is not authorized.
- Records the rejection.
- Prevents automatic progression to publishing.

### Approval Gate

```mermaid
flowchart LR
    A[Generated Package]
    B[Validation]
    C[Human Approval]
    D[Publishing Eligibility]

    A --> B
    B --> C
    C --> D
```

### Approval Requirements

- Reviewer identity should be recorded.
- AI must not impersonate a human reviewer.
- Rejected packages must not be published automatically.
- Compliance failures must remain visible.
- Material edits should receive appropriate revalidation.
- Publishing must depend on actual recorded approval.

---

## 19. Demo Mode and Live Mode

Nexus Studio supports a demonstrable fallback experience
and integration with live external services.

### Demo Mode

Used for local development and demonstrations.

Features:

- Sample matches.
- Seed data.
- Local state.
- Fallback content packages.
- Illustrative execution replay.
- Demo review interactions.

Demo content must not be presented as proof of real
external AI execution or real social publication.

### Live Mode

Used when the required external services are configured.

Features:

- n8n workflow requests.
- Supabase persistence.
- Available execution evidence.
- Live result retrieval.
- Recorded human decisions.
- Configured publication integrations.

### Comparison

| Feature | Demo Mode | Live Mode |
|---|---|---|
| Match data | Sample data | Configured records |
| Generation | Fallback templates | Configured AI workflow |
| Storage | Local fallback or configured store | Supabase |
| Execution display | Demo replay | Recorded evidence |
| Approvals | Demo interaction | Real reviewer decisions |
| Publishing | Illustrative | Configured integration |
| External AI | Not independently executed by fallback | Depends on workflow execution |

A successful demonstration does not prove that all
production integrations are operational.

---

## 20. Tactical Execution Network

The Tactical AI Network visualizes the content pipeline.

### Responsibilities

- Display workflow stages.
- Display available execution status.
- Present evidence.
- Identify blocked operations.
- Explain AI agent relationships.
- Show human approval separately.

### Execution Status

```typescript
type TraceStatus =
  | "pending"
  | "running"
  | "done"
  | "blocked"
  | "failed";
```

### Execution Layers

```typescript
type TraceLayer =
  | "Portal"
  | "n8n workflow"
  | "Supabase DB trigger"
  | "Storage"
  | "Database";
```

### Execution Trace Step

```typescript
interface ExecutionTraceStep {
  id: string;
  title: string;
  layer: TraceLayer;
  status: TraceStatus;
  durationMs: number;
  evidence?: Record<string, unknown>;
}
```

### Main Source Files

```text
src/components/studio/execution-trace.tsx
src/components/studio/tactical-network/tactical-network.tsx
src/components/studio/tactical-network/tactical-snapshot.tsx
src/lib/trace/tactical-mapper.ts
```

### Execution Principles

- Do not fabricate live agent events.
- Do not fabricate execution durations.
- Distinguish demo replay from actual processing.
- Display only available execution evidence.
- Do not mark human approval as completed automatically.

---

## 21. Project Structure

The following tree covers the known portal source
inventory and confirmed project files.

```text
DEPI-Final-Project/
|
|-- README.md
|-- package.json
|-- package-lock.json
|-- .gitignore
|-- .env.example
|
|-- public/
|   `-- images/
|       |-- landing-arena.png
|       |-- ocean-hero.png
|       |-- ocean-stadium.png
|       |-- stadium-background.png
|       `-- stadium-hero.png
|
|-- scripts/
|   `-- seed.ts
|
`-- src/
    |
    |-- app/
    |   |
    |   |-- api/
    |   |   |-- approvals/
    |   |   |   `-- route.ts
    |   |   |-- audit/
    |   |   |   `-- route.ts
    |   |   |-- dashboard/
    |   |   |   `-- route.ts
    |   |   |-- demo/
    |   |   |   `-- reset/
    |   |   |       `-- route.ts
    |   |   |-- matches/
    |   |   |   |-- route.ts
    |   |   |   `-- [id]/
    |   |   |       `-- route.ts
    |   |   |-- n8n/
    |   |   |   |-- guardrail-test/
    |   |   |   |   `-- route.ts
    |   |   |   |-- intake/
    |   |   |   |   `-- route.ts
    |   |   |   `-- playbook-ingest/
    |   |   |       `-- route.ts
    |   |   |-- packages/
    |   |   |   `-- [id]/
    |   |   |       `-- route.ts
    |   |   |-- playbook/
    |   |   |   `-- search/
    |   |   |       `-- route.ts
    |   |   |-- reports/
    |   |   |   `-- route.ts
    |   |   `-- sponsors/
    |   |       `-- route.ts
    |   |
    |   |-- approvals/page.tsx
    |   |-- architecture/page.tsx
    |   |-- architecture/architecture.css
    |   |-- audit/page.tsx
    |   |-- dashboard/page.tsx
    |   |-- guardrails/page.tsx
    |   |-- matches/page.tsx
    |   |-- matches/[id]/page.tsx
    |   |-- packages/[id]/page.tsx
    |   |-- playbook/page.tsx
    |   |-- reports/page.tsx
    |   |-- run-demo/page.tsx
    |   |
    |   |-- layout.tsx
    |   |-- page.tsx
    |   |-- loading.tsx
    |   |-- not-found.tsx
    |   |-- icon.svg
    |   |-- opengraph-image.tsx
    |   |-- globals.css
    |   |-- landing.css
    |   |-- stadium-theme.css
    |   |-- nexus-background.css
    |   |-- nexus-cleanup.css
    |   |-- nexus-compliance.css
    |   |-- nexus-dashboard.css
    |   |-- nexus-dashboard-final.css
    |   |-- nexus-effects.css
    |   |-- nexus-final-polish.css
    |   |-- nexus-insights.css
    |   |-- nexus-interactive.css
    |   |-- nexus-launch.css
    |   |-- nexus-layout.css
    |   |-- nexus-matches.css
    |   |-- nexus-navigation.css
    |   |-- nexus-ocean-theme.css
    |   |-- nexus-review.css
    |   |-- nexus-tactical.css
    |   `-- nexus-topbar.css
    |
    |-- components/
    |   |-- providers.tsx
    |   |-- status-badge.tsx
    |   |
    |   |-- demo/
    |   |   `-- demo-match-fab.tsx
    |   |
    |   |-- effects/
    |   |   |-- landing-energy.tsx
    |   |   |-- landing-energy.css
    |   |   |-- matchday-launch-effects.tsx
    |   |   `-- stadium-effects.tsx
    |   |
    |   |-- layout/
    |   |   |-- portal-shell.tsx
    |   |   |-- command-palette.tsx
    |   |   |-- marketing-navbar.tsx
    |   |   `-- marketing-navbar.css
    |   |
    |   |-- react-bits/
    |   |   |-- animated-list.tsx
    |   |   |-- call-chip.tsx
    |   |   |-- fuse-button.tsx
    |   |   |-- glide-select.tsx
    |   |   |-- hold-button.tsx
    |   |   |-- segmented-control.tsx
    |   |   |-- spring-check.tsx
    |   |   |-- status-mark.tsx
    |   |   |-- thought-line.tsx
    |   |   `-- warm-tooltip.tsx
    |   |
    |   |-- studio/
    |   |   |-- assistant-button.tsx
    |   |   |-- empty-state.tsx
    |   |   |-- error-state.tsx
    |   |   |-- execution-trace.tsx
    |   |   |-- feed-list.tsx
    |   |   |-- json-viewer.tsx
    |   |   |-- kpi-card.tsx
    |   |   |-- page-header.tsx
    |   |   |-- page-transition.tsx
    |   |   |-- scoreboard.tsx
    |   |   |-- stat-card.tsx
    |   |   |-- timeline.tsx
    |   |   `-- tactical-network/
    |   |       |-- tactical-network.tsx
    |   |       `-- tactical-snapshot.tsx
    |   |
    |   `-- ui/
    |       |-- badge.tsx
    |       |-- button.tsx
    |       |-- card.tsx
    |       |-- dialog.tsx
    |       |-- input.tsx
    |       |-- skeleton.tsx
    |       |-- table.tsx
    |       `-- tabs.tsx
    |
    |-- hooks/
    |   `-- use-realtime-feed.ts
    |
    `-- lib/
        |-- auth/
        |-- data/
        |-- i18n/
        |-- supabase/
        `-- trace/
            `-- tactical-mapper.ts
```

Additional configuration, database migrations, workflow
exports, and library files may exist in the repository.

Use the following command to inspect the authoritative
tracked file inventory:

```bash
git ls-files
```

---

## 22. Detailed File Documentation

### 22.1 Root Files

| File | Responsibility |
|---|---|
| `README.md` | Project documentation. |
| `package.json` | Dependencies, metadata, and npm scripts. |
| `package-lock.json` | Resolved dependency versions. |
| `.gitignore` | Excludes local, generated, and sensitive files. |
| `.env.example` | Environment configuration template. |
| `scripts/seed.ts` | Database seed operation. |

### 22.2 Application-Level Files

Located in `src/app/`.

| File | Responsibility |
|---|---|
| `layout.tsx` | Root layout, fonts, global styles, providers, and application shell. |
| `page.tsx` | Marketing landing page. |
| `loading.tsx` | Route loading interface. |
| `not-found.tsx` | Custom 404 page. |
| `icon.svg` | Application branding icon. |
| `opengraph-image.tsx` | Social sharing preview image. |
| `globals.css` | Global CSS variables and shared styling. |

### 22.3 Page Files

| File | Responsibility |
|---|---|
| `dashboard/page.tsx` | Dashboard analytics and monitoring. |
| `run-demo/page.tsx` | Pipeline intake and execution demonstration. |
| `matches/page.tsx` | Match browsing and filtering. |
| `matches/[id]/page.tsx` | Match details and associated artifacts. |
| `approvals/page.tsx` | Human approval queue. |
| `packages/[id]/page.tsx` | Complete package inspection and review. |
| `guardrails/page.tsx` | Validation tests. |
| `playbook/page.tsx` | Sponsor document management. |
| `reports/page.tsx` | Reporting and export interface. |
| `audit/page.tsx` | Operational records and evidence. |
| `architecture/page.tsx` | Interactive system architecture. |

### 22.4 Backend Route Files

Located in `src/app/api/`.

| File | Responsibility |
|---|---|
| `approvals/route.ts` | Approval-related API operations. |
| `audit/route.ts` | Audit record retrieval. |
| `dashboard/route.ts` | Dashboard information retrieval. |
| `demo/reset/route.ts` | Demo reset operation. |
| `matches/route.ts` | Match listing operations. |
| `matches/[id]/route.ts` | Individual match retrieval. |
| `n8n/intake/route.ts` | Intake processing, integration, and fallback. |
| `n8n/guardrail-test/route.ts` | Guardrail test coordination. |
| `n8n/playbook-ingest/route.ts` | Document ingestion coordination. |
| `packages/[id]/route.ts` | Package operations. |
| `playbook/search/route.ts` | Sponsor policy search. |
| `reports/route.ts` | Reporting operations. |
| `sponsors/route.ts` | Sponsor information. |

### 22.5 Layout Components

Located in `src/components/layout/`.

| File | Responsibility |
|---|---|
| `portal-shell.tsx` | Workspace layout, sidebar, topbar, navigation, and shared portal behavior. |
| `command-palette.tsx` | Searchable commands and quick navigation. |
| `marketing-navbar.tsx` | Public landing page navigation. |
| `marketing-navbar.css` | Marketing navbar appearance and scroll transitions. |

### 22.6 Global Components

| File | Responsibility |
|---|---|
| `providers.tsx` | Shared application providers and context composition. |
| `status-badge.tsx` | Reusable status representation. |
| `demo/demo-match-fab.tsx` | Floating demo-related interface control. |

### 22.7 Visual Effect Components

Located in `src/components/effects/`.

| File | Responsibility |
|---|---|
| `landing-energy.tsx` | Landing page atmospheric visual effects. |
| `landing-energy.css` | Energy shards, trails, lighting, and mist styling. |
| `matchday-launch-effects.tsx` | Run Demo launch-related visual interactions. |
| `stadium-effects.tsx` | Shared stadium-inspired interaction effects. |

These components are presentation utilities. They do
not independently execute AI workflows.

### 22.8 Studio Components

Located in `src/components/studio/`.

| File | Responsibility |
|---|---|
| `assistant-button.tsx` | Record-oriented portal assistance. |
| `empty-state.tsx` | Reusable no-data interface. |
| `error-state.tsx` | Reusable error feedback. |
| `execution-trace.tsx` | Workflow trace presentation. |
| `feed-list.tsx` | Operational activity feed. |
| `json-viewer.tsx` | Structured JSON presentation. |
| `kpi-card.tsx` | Key performance indicator display. |
| `page-header.tsx` | Reusable page heading. |
| `page-transition.tsx` | Route-level entrance transitions. |
| `scoreboard.tsx` | Team names, scores, and match information. |
| `stat-card.tsx` | Reusable statistics card. |
| `timeline.tsx` | Chronological activity presentation. |

### 22.9 Tactical Network Components

| File | Responsibility |
|---|---|
| `tactical-network.tsx` | Interactive workflow execution visualization. |
| `tactical-snapshot.tsx` | Compact package execution summary. |
| `execution-trace.tsx` | Connects execution data with trace presentation. |
| `tactical-mapper.ts` | Maps recorded steps and evidence into tactical stage information. |

### 22.10 React Bits Components

Located in `src/components/react-bits/`.

These files provide reusable interaction primitives.
Their names describe the intended interface roles.

| File | Responsibility |
|---|---|
| `animated-list.tsx` | Animated list presentation. |
| `call-chip.tsx` | Compact chip-style interface element. |
| `fuse-button.tsx` | Styled interactive button. |
| `glide-select.tsx` | Animated selection control. |
| `hold-button.tsx` | Hold-to-confirm interaction. |
| `segmented-control.tsx` | Selection between interface options. |
| `spring-check.tsx` | Animated check interaction. |
| `status-mark.tsx` | Visual status marker. |
| `thought-line.tsx` | Styled progress or activity presentation. |
| `warm-tooltip.tsx` | Contextual tooltip. |

### 22.11 Base UI Components

Located in `src/components/ui/`.

| File | Responsibility |
|---|---|
| `badge.tsx` | Compact labels. |
| `button.tsx` | Reusable buttons. |
| `card.tsx` | Reusable content containers. |
| `dialog.tsx` | Modal dialogs. |
| `input.tsx` | Form input fields. |
| `skeleton.tsx` | Loading placeholders. |
| `table.tsx` | Structured tabular data. |
| `tabs.tsx` | Tabbed interfaces. |

### 22.12 Library and Hook Files

| File or Module | Responsibility |
|---|---|
| `src/lib/auth/context.tsx` or corresponding context module | Authentication context and session-related UI state. |
| `src/lib/data/seed-data.ts` | Sample match and package data. |
| `src/lib/data/mock-store.ts` | Mock or fallback studio data storage. |
| `src/lib/i18n/context.tsx` or corresponding context module | Language selection and translation context. |
| `src/lib/supabase/client.ts` | Browser-side Supabase integration. |
| `src/lib/supabase/server.ts` | Server-side Supabase integration. |
| `src/lib/trace/tactical-mapper.ts` | Execution trace mapping. |
| `src/hooks/use-realtime-feed.ts` | Real-time refresh and update subscription behavior. |

Module extensions and additional files should be
confirmed against the complete repository inventory.

### 22.13 CSS Files

Located in `src/app/` unless otherwise specified.

| File | Responsibility |
|---|---|
| `globals.css` | Global styles, tokens, and base rules. |
| `landing.css` | Public landing page layout and animations. |
| `stadium-theme.css` | Stadium-inspired visual foundation. |
| `nexus-layout.css` | Shared workspace structure. |
| `nexus-dashboard.css` | Main dashboard styling. |
| `nexus-dashboard-final.css` | Dashboard refinements and final visual adjustments. |
| `nexus-effects.css` | Shared visual effects. |
| `nexus-interactive.css` | Interactive presentation enhancements. |
| `nexus-tactical.css` | Tactical AI Network presentation. |
| `nexus-launch.css` | Run Demo launch experience. |
| `nexus-cleanup.css` | Targeted layout corrections and overrides. |
| `nexus-ocean-theme.css` | Ocean-inspired color and visual theme. |
| `nexus-navigation.css` | Navigation and sidebar styling. |
| `nexus-background.css` | Workspace background treatment. |
| `nexus-topbar.css` | Workspace header and topbar styling. |
| `nexus-matches.css` | Match listing and details styling. |
| `nexus-review.css` | Approvals and package review styling. |
| `nexus-compliance.css` | Guardrails and playbook styling. |
| `nexus-insights.css` | Reports and audit styling. |
| `nexus-final-polish.css` | Final shared interface refinements. |
| `architecture/architecture.css` | Interactive architecture page styling. |

Additional component-level styles:

| File | Responsibility |
|---|---|
| `components/effects/landing-energy.css` | Atmospheric landing effects. |
| `components/layout/marketing-navbar.css` | Marketing navigation styles. |

CSS files may depend on import order and shared
selectors. Do not remove a stylesheet without checking
its references and affected pages.

### 22.14 Public Assets

Located in `public/images/`.

| File | Responsibility |
|---|---|
| `landing-arena.png` | Cinematic landing page background. |
| `ocean-hero.png` | Ocean-themed hero artwork. |
| `ocean-stadium.png` | Ocean-themed workspace background. |
| `stadium-background.png` | Stadium background asset. |
| `stadium-hero.png` | Stadium hero asset. |

Earlier and newer visual assets coexist because some
stylesheets may still reference the original images.

---

## 23. UI and UX Design

### Design Concept

Nexus Studio uses a cinematic esports-inspired interface.

The visual identity combines dark stadium environments,
ocean-inspired colors, glass-like surfaces, subtle
lighting, and tactical interface elements.

### Color Palette

| Color | Hex | Purpose |
|---|---|---|
| Deep Midnight | `#020811` | Main dark background. |
| Midnight Navy | `#04101D` | Secondary background. |
| Ocean Navy | `#071C2C` | Panel background. |
| Deep Teal | `#082735` | Surface accents. |
| Royal Blue | `#1764C0` | Primary action accent. |
| Cyan | `#00BFF3` | Interactive highlights. |
| Emerald | `#008B79` | Positive accents. |
| Mint | `#37E6B0` | Success indicators. |
| Ice Blue | `#A5E7FF` | Highlighted content. |
| Border Blue | `#17445E` | Surface boundaries. |
| Primary Text | `#F1F6FC` | Dark-mode primary text. |
| Muted Text | `#91A9BD` | Secondary information. |

### Design Principles

- Clear visual hierarchy.
- Consistent navigation.
- Responsive components.
- Accessible interactive controls.
- Consistent status indicators.
- Meaningful feedback.
- Readable typography.
- Visually distinct primary actions.

### Navigation

The application separates public navigation from the
authenticated workspace-style navigation.

The workspace sidebar remains physically on the left
in both English and Arabic interface modes.

### Internationalization

The portal supports:

- English interface.
- Arabic interface.
- RTL text direction where appropriate.
- Language-dependent labels.

Generated content additionally targets Egyptian Arabic.

### Animation

Animations are used for:

- Landing page presentation.
- Navigation feedback.
- Card interactions.
- Page transitions.
- Tactical workflow visualization.
- Dashboard visual feedback.

Reduced-motion preferences should be respected.

Animations must not interfere with functionality
or misrepresent workflow execution.

---

## 24. Security and Ethics

### Authentication

Supabase Auth provides the authentication infrastructure
used by the portal.

Production operations must enforce authentication and
authorization on the server, not only in the interface.

### Database Security

Production requirements include:

- Appropriate Row Level Security policies.
- Least-privilege access.
- Controlled database writes.
- Protected administrative credentials.
- Restricted access to sponsor documents.

### API Security

Recommended controls include:

- Request validation.
- Authentication checks.
- Authorization checks.
- Rate limiting.
- Safe error responses.
- Request size limits.
- Server-only secret handling.

### Webhook Security

Production n8n and Slack integrations should implement:

- Webhook authentication.
- Slack signature verification.
- Replay protection.
- Secure credentials.
- HTTPS endpoints.
- Safe input validation.

These controls must be verified against deployed
configuration before production use.

### Secret Management

Never commit:

- API keys.
- LLM provider credentials.
- Supabase service-role keys.
- Slack bot tokens.
- Slack signing secrets.
- Private webhook credentials.
- Production database passwords.

### AI Ethics

Nexus Studio is designed around:

- Human accountability.
- Factual accuracy.
- Sponsor transparency.
- Traceable decisions.
- No fabricated reviewer identity.
- No fabricated publishing evidence.
- Clear distinction between demo and live execution.

---

## 25. Installation

### Prerequisites

- Node.js compatible with the project's Next.js version.
- npm.
- Git.
- Visual Studio Code or another editor.

For live integration:

- Supabase project.
- n8n environment.
- Configured AI provider.
- Slack application.
- Required external credentials.

### Clone Repository

```bash
git clone https://github.com/soliman-soli/DEPI-Final-Project.git
```

```bash
cd DEPI-Final-Project
```

### Install Dependencies

```bash
npm ci
```

Using `npm ci` installs dependencies according to the
committed lock file.

### Open Project

```bash
code .
```

### Start Development Server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## 26. Environment Configuration

Use the repository's `.env.example` as the authoritative
environment variable template.

### Windows CMD

```cmd
copy .env.example .env.local
```

### PowerShell

```powershell
Copy-Item .env.example .env.local
```

### Linux or macOS

```bash
cp .env.example .env.local
```

### Configuration Categories

| Category | Purpose |
|---|---|
| Supabase URL | Identify the configured Supabase project. |
| Public Supabase key | Browser-side Supabase access. |
| Server-only Supabase credentials | Privileged server-side operations. |
| n8n intake URL | Studio pipeline integration. |
| n8n guardrail URL | Validation test integration. |
| n8n ingestion URL | Sponsor document processing. |
| Webhook authentication | Protected integration requests. |
| Slack credentials | Configured review and media desk operations. |
| AI provider credentials | Model and embedding integrations. |

The exact variable names must match `.env.example`
and the application code.

Slack and AI credentials may be stored directly in
n8n's credential manager rather than in the frontend
application environment.

Do not prefix private credentials with `NEXT_PUBLIC_`.

---

## 27. Supabase Setup

### Step 1 — Create Project

Create a Supabase project for the live environment.

### Step 2 — Configure Database

Apply the project's actual SQL migrations in the
documented migration order.

Do not create production tables from the conceptual
ER diagram alone.

### Step 3 — Configure Vector Retrieval

Enable the required vector extension and apply the
project's vector schema and retrieval functions.

### Step 4 — Configure Authentication

Configure the intended authentication providers and
authorized application URLs.

### Step 5 — Configure Storage

Create the storage buckets required by the actual
application and n8n integrations.

### Step 6 — Configure Realtime

Enable subscriptions or replication for the tables
required by the application's update mechanisms.

### Step 7 — Configure Environment Variables

Populate the application environment using the actual
Supabase project information.

### Step 8 — Seed Database

The project provides the following npm script:

```bash
npm run seed
```

Inspect `scripts/seed.ts` before executing the command.

Run seed operations only against the intended development
or demonstration environment.

---

## 28. n8n Setup

### Step 1 — Prepare n8n

Use an available n8n cloud or self-hosted environment.

### Step 2 — Import Workflow Exports

Import the actual workflow JSON files corresponding to:

- Studio Pipeline.
- Slack Interactions.
- Scheduled Jobs and Guardrail Tests.
- Slack Media Desk Agent.
- Playbook Ingestion.

### Step 3 — Configure Credentials

Depending on the workflow, configure:

- AI model provider.
- Embedding provider.
- Supabase connection.
- Slack application.
- Publishing integrations.
- Required HTTP authentication.

### Step 4 — Configure Webhooks

Connect the relevant workflow webhook URLs to the
portal's server-side environment configuration.

### Step 5 — Verify Workflow Logic

Check:

- Input schemas.
- Agent prompts.
- Output parsers.
- Sponsor filters.
- Validation rules.
- Rewrite counter.
- Human approval conditions.
- Failure handling.

### Step 6 — Configure Schedules

Verify:

- Hourly publisher schedule.
- Weekly Monday 08:00 report schedule.
- Intended timezone.

### Step 7 — Test Before Activation

Test with non-production match data and credentials.

Keep external publishing disabled until approval checks
and publication eligibility have been verified.

---

## 29. Slack Integration

Slack is used as a communication and review channel.

### Main Functions

- Notify reviewers.
- Present generated content.
- Collect approval decisions.
- Collect change requests.
- Collect rejection decisions.
- Provide conversational media desk assistance.

### Setup Overview

1. Create or configure a Slack application.
2. Configure required permissions.
3. Configure relevant bot events.
4. Enable interactivity.
5. Connect the configured n8n webhook endpoints.
6. Install the application in the intended workspace.
7. Test message delivery.
8. Test review actions.
9. Verify reviewer identity and request authentication.

### Review Interaction

```mermaid
sequenceDiagram
    participant N8N as n8n
    participant Slack
    actor Reviewer
    participant DB as Database

    N8N->>Slack: Send review package
    Slack->>Reviewer: Present review actions
    Reviewer->>Slack: Select decision
    Slack->>N8N: Send interaction
    N8N->>DB: Record decision
    N8N->>Slack: Update response
```

Exact scopes, callback URLs, and event subscriptions
depend on the deployed Slack application.

---

## 30. Running the Application

### Development Mode

```bash
npm run dev
```

Default local URL:

```text
http://localhost:3000
```

### Type Checking

```bash
npm run typecheck
```

Checks TypeScript compilation without emitting files.

### Linting

```bash
npm run lint
```

Checks code quality using ESLint.

### Production Build

```bash
npm run build
```

Creates an optimized production build.

### Production Start

```bash
npm run start
```

Requires a successful production build.

### Seed Operation

```bash
npm run seed
```

Runs the configured database seed script.

### Available npm Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start development server. |
| `npm run build` | Build production application. |
| `npm run start` | Start production application. |
| `npm run lint` | Run ESLint. |
| `npm run typecheck` | Run TypeScript checks. |
| `npm run seed` | Execute seed script. |

### Full Validation Command

For Windows CMD:

```cmd
npm run typecheck && npm run lint && npm run build
```

---

## 31. End-to-End Demonstration

### Step 1 — Landing Page

Open the application.

Inspect:

- Nexus branding.
- Cinematic introduction.
- AI agents.
- Workflow descriptions.
- Human approval principles.

### Step 2 — Dashboard

Open:

```text
/dashboard
```

Inspect:

- KPIs.
- Match statistics.
- Approval information.
- Recent activity.
- Latest content package.

### Step 3 — Run Demo

Open:

```text
/run-demo
```

Select a sample match.

Review:

- Team names.
- Final score.
- Winner.
- MVP.
- Match statistics.

Start generation.

### Step 4 — Observe Workflow

Inspect the Tactical AI Network.

Verify:

- Execution mode.
- Recorded stages.
- Available evidence.
- Validation results.
- Human approval state.

### Step 5 — Inspect Match

Open the generated match record.

Review:

- Scoreboard.
- Match information.
- Related content package.

### Step 6 — Inspect Package

Review:

- English content.
- Egyptian Arabic content.
- Platform-specific variants.
- Sponsor compliance.
- Claim evidence.
- Design briefs.

### Step 7 — Human Review

Open:

```text
/approvals
```

Select the appropriate review decision.

Verify that the decision is represented separately
from content generation.

### Step 8 — Guardrails

Open:

```text
/guardrails
```

Run supported validation test scenarios.

### Step 9 — Sponsor Playbook

Open:

```text
/playbook
```

Inspect sponsor policies and retrieval behavior.

### Step 10 — Reports

Open:

```text
/reports
```

Inspect available reporting information.

### Step 11 — Audit

Open:

```text
/audit
```

Inspect recorded activity and decision evidence.

### Step 12 — Architecture

Open:

```text
/architecture
```

Explain the system's logical architecture, data flow,
and workflow relationships.

---

## 32. Testing Strategy

### Frontend Testing

| Test | Expected Result |
|---|---|
| Landing page | Renders successfully. |
| Navigation | Correct page opens. |
| Dashboard | Available data is displayed. |
| Responsive layout | Interface adapts to screen size. |
| Dark mode | Dark theme applies correctly. |
| Light mode | Light theme applies correctly. |
| Arabic language | Translated labels and RTL behavior work. |
| Command palette | Supported commands are available. |
| Loading state | Feedback appears during loading. |
| Empty state | No-data state is handled correctly. |
| Error state | Failures produce understandable feedback. |

### Workflow Testing

| Test | Expected Result |
|---|---|
| Valid match payload | Intake is accepted. |
| Missing mandatory input | Validation rejects or reports the invalid request. |
| Successful generation | Package artifacts become available. |
| Banned brand | Validation detects the violation. |
| Missing sponsor tag | Validation detects the missing requirement. |
| Excessive characters | Platform constraint is reported. |
| First rewrite | Failed content is revised where configured. |
| Rewrite limit | Automatic revision stops after the configured limit. |
| Human approval | Reviewer decision is recorded. |
| Request changes | Feedback is recorded. |
| Rejection | Package is not automatically publishable. |
| Publishing failure | Failure is recorded rather than marked successful. |

### RAG Testing

| Test | Expected Result |
|---|---|
| Valid PDF | Document is processed by configured ingestion. |
| Invalid file | Unsupported input is rejected. |
| Relevant query | Matching policy passages are returned. |
| Unrelated query | Missing evidence is not fabricated. |
| Multiple sponsors | Retrieval respects sponsor separation. |

### Security Testing

Recommended production verification:

- Unauthorized access.
- Invalid webhook authentication.
- Missing or invalid Slack signature.
- Unauthorized approval attempt.
- Unauthorized document access.
- Oversized input.
- Duplicate publication attempt.
- Cross-sponsor document retrieval.
- Prompt injection through sponsor documents.

### Build Validation

```bash
npm run typecheck
npm run lint
npm run build
```

A passing build does not replace runtime integration
testing.

---

## 33. Deployment

### Recommended Deployment Architecture

```mermaid
flowchart TD
    U[Users]
    WEB[Deployed Next.js Portal]
    N8N[Hosted n8n]
    SB[Supabase]
    SLACK[Slack]
    AI[Configured AI Provider]

    U --> WEB
    WEB --> SB
    WEB --> N8N
    N8N --> SB
    N8N --> AI
    N8N --> SLACK
```

### Deployment Checklist

1. Confirm production environment variables.
2. Run TypeScript checks.
3. Run ESLint.
4. Generate the production build.
5. Configure the web hosting platform.
6. Configure Supabase authentication URLs.
7. Configure n8n production webhooks.
8. Configure Slack production callbacks.
9. Verify database access policies.
10. Verify human approval requirements.
11. Test publishing using controlled accounts.
12. Verify logging and failure handling.

### Vercel Deployment

The Next.js portal can be deployed through a compatible
hosting platform such as Vercel.

General steps:

1. Import the GitHub repository.
2. Select the `main` branch.
3. Configure environment variables.
4. Confirm the build configuration.
5. Deploy.
6. Test the deployed application.

The final deployed URL should be added to this README
after production deployment is verified.

---

## 34. Git Workflow

### Main Branches

| Branch | Purpose |
|---|---|
| `main` | Primary integrated project version. |
| `development` | Development and integration. |
| `backup-main-before-redesign` | Backup of the previous main branch. |

### Start Development

```bash
git switch development
git pull --ff-only origin development
```

### Inspect Changes

```bash
git status
git diff
```

### Validate Before Commit

```bash
npm run typecheck
npm run lint
npm run build
```

### Stage Changes

```bash
git add .
git diff --cached --check
```

### Commit

```bash
git commit -m "feat: describe implemented feature"
```

### Push

```bash
git push origin development
```

### Recommended Integration

Create a pull request from `development` into `main`.

Review the changes and merge after successful validation.

### Commit Message Convention

| Prefix | Purpose |
|---|---|
| `feat:` | New feature. |
| `fix:` | Bug fix. |
| `docs:` | Documentation. |
| `refactor:` | Internal code restructuring. |
| `style:` | Formatting or presentation changes. |
| `test:` | Tests. |
| `chore:` | Maintenance. |

### Force Push Policy

Force pushes should not be part of the normal team workflow.

A branch replacement requires explicit team coordination,
a backup, and verification of the resulting history.

---

## 35. Troubleshooting

### Application Does Not Start

Check dependencies:

```bash
npm ci
```

Check the development server:

```bash
npm run dev
```

### TypeScript Errors

```bash
npm run typecheck
```

Review the reported file and line number.

### ESLint Errors

```bash
npm run lint
```

Resolve the reported violations before integration.

### Production Build Failure

```bash
npm run build
```

Check:

- Environment configuration.
- TypeScript errors.
- Missing imports.
- Font or external resource loading.
- Server and client component boundaries.

### Supabase Connection Failure

Check:

- Project URL.
- Credentials.
- Network access.
- Database migrations.
- Authentication configuration.
- Row Level Security policies.

### n8n Workflow Does Not Execute

Check:

- Webhook URL.
- Workflow activation.
- Request method.
- Authentication.
- Input schema.
- n8n execution logs.
- Configured credentials.

### Package Does Not Appear

Check:

- Workflow execution result.
- Match identifier.
- Database persistence.
- Package identifier.
- Match-detail API response.
- Live polling timeout.
- Execution mode.

### Playbook Search Returns No Results

Check:

- Document ingestion.
- Text extraction.
- Embedding generation.
- Sponsor association.
- Vector storage.
- Search function configuration.

### Slack Buttons Do Not Work

Check:

- Slack interactivity configuration.
- Callback URL.
- Application permissions.
- Request authentication.
- Package identifiers.
- Reviewer identity resolution.

### Animation Appears Instantly

Inspect CSS rules affecting:

```css
opacity
transform
animation
transition
visibility
```

Rules using `!important` may override entrance animations.

Also check the browser's reduced-motion preference.

The fix should preserve accessibility behavior rather
than disabling reduced-motion support globally.

### Git Line Ending Warnings

Warnings such as:

```text
LF will be replaced by CRLF
```

are usually related to platform line ending conversion.

Check staged content with:

```bash
git diff --cached --check
```

---

## 36. Known Limitations

- Demo fallback uses illustrative content and replay
  rather than independently executing every external AI agent.

- Live execution depends on correctly configured n8n,
  Supabase, AI providers, and external integrations.

- The portal does not necessarily receive real-time events
  for every individual n8n node.

- Execution durations must not be invented when unavailable.

- Sponsor compliance assessments depend on the quality
  and completeness of sponsor documents.

- RAG retrieval does not guarantee contractual accuracy.

- Human approval does not guarantee successful publication.

- The portal assistant is separate from the external
  Slack Media Desk Agent.

- Final graphic creation may require a human designer.

- Workflow diagrams represent logical architecture.

- Complete physical database schema documentation
  requires inspection of the actual SQL migrations.

- Exact node-level n8n documentation requires the exported
  workflow JSON files.

- Production readiness requires runtime integration,
  security, and publishing tests.

---

## 37. Future Improvements

### AI and Automation

- More detailed claim verification.
- Improved sponsor policy citation.
- Structured AI output validation.
- Better retry and failure recovery.
- Additional social media platforms.
- Expanded bilingual editorial support.

### Execution Monitoring

- Live per-node execution events.
- Verified agent execution durations.
- WebSocket or event-stream updates.
- Improved execution history.
- Centralized error monitoring.

### Security

- Expanded role-based authorization.
- Stronger webhook verification.
- Improved audit retention.
- Rate limiting.
- More comprehensive security tests.

### Database and RAG

- Sponsor-specific retrieval evaluation.
- Improved document metadata.
- Playbook version management.
- Document re-ingestion controls.
- Retrieval quality monitoring.

### User Experience

- Additional responsive refinements.
- Improved accessibility testing.
- User-configurable dashboard layouts.
- More detailed operational analytics.
- Performance optimization.

### Reporting

- Sponsor-specific reports.
- Extended publication metrics.
- Scheduled reporting preferences.
- Additional evidence export formats.

---

## 38. Project Team

### Digital Egypt Pioneers Initiative

This project was developed as part of the DEPI final
project program.

### Team Responsibilities

The project includes responsibilities across:

- Business analysis.
- System architecture.
- AI agent design.
- n8n workflow development.
- Backend integration.
- Database configuration.
- Frontend development.
- UI and UX design.
- Testing.
- Documentation.
- Deployment.

### Repository

[DEPI Final Project](https://github.com/soliman-soli/DEPI-Final-Project)

Individual team member names and verified contribution
details can be maintained in this section.

---

## 39. Conclusion

Nexus Studio demonstrates how multi-agent AI automation
can support esports content production while maintaining
human control, factual accountability, and sponsor
compliance.

The platform connects match data, bilingual content
generation, policy retrieval, deterministic validation,
human review, and operational reporting into a unified
workspace.

Its purpose is not to eliminate media teams.

Its purpose is to help media teams work faster, maintain
higher editorial consistency, and make better-informed
publishing decisions.

The combination of Next.js, TypeScript, Supabase,
n8n, RAG, Slack, and specialized AI agents provides a
foundation for an extensible esports content ecosystem.

---

<div align="center">

# NEXUS STUDIO

**Research. Create. Review. Deliver.**

### From Matchday to Masterpiece.

Built for speed.  
Designed for trust.  
Controlled by humans.

**Digital Egypt Pioneers Initiative — Final Project**

</div>