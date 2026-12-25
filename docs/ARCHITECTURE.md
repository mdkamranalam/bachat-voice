# Bachat Voice — System Architecture

> **Core Principle:** The AI understands natural language and speech. **Your backend owns validation, persistence, and every financial calculation.**

This document describes the complete technical architecture for **Bachat Voice**, a multilingual, voice-first personal finance assistant built with **React, TypeScript, Node.js/Express, PostgreSQL/Prisma, Zod, and Sarvam AI**.

It clearly distinguishes between **currently implemented** components (Phase 0 & Phase 1) and **planned** components (Phases 2–10).

---

## Table of Contents

1. [Architecture Status Snapshot](#1-architecture-status-snapshot)
2. [High-Level System Architecture](#2-high-level-system-architecture)
3. [End-to-End Request Flows](#3-end-to-end-request-flows)
4. [Monorepo & Backend Layering](#4-monorepo--backend-layering)
5. [Frontend Architecture](#5-frontend-architecture)
6. [Sarvam AI Integration Layer](#6-sarvam-ai-integration-layer)
7. [Data Architecture & Database Schema](#7-data-architecture--database-schema)
8. [REST API Contract](#8-rest-api-contract)
9. [Financial Data Integrity & Safeguards](#9-financial-data-integrity--safeguards)
10. [Security Architecture](#10-security-architecture)
11. [Deployment Topology](#11-deployment-topology)
12. [Future Evolution & Scalability](#12-future-evolution--scalability)
13. [Key Architectural Decisions (ADRs)](#13-key-architectural-decisions-adrs)

---

## 1. Architecture Status Snapshot

| Component | Location | Status |
|---|---|---|
| Repo hygiene (`.gitignore`, `.env.example`) | Root, `apps/api/` | **Implemented** |
| TypeScript (`NodeNext`, `strict`) + `tsx` | `apps/api/tsconfig.json`, `package.json` | **Implemented** |
| Fail-fast Zod environment config | `apps/api/src/config/env.ts` | **Implemented** |
| Sarvam 105B client wrapper (REST) | `apps/api/src/lib/sarvam.ts` | **Implemented** |
| Sarvam 105B SDK smoke test (`sarvamai`) | `apps/api/scripts/test-sarvam.ts` | **Implemented & Verified** |
| Structured expense extraction + Zod | `apps/api/src/features/expenses/` | Planned (Phase 2) |
| Express REST API | `apps/api/src/app.ts`, `server.ts` | Planned (Phase 3) |
| PostgreSQL + Prisma ORM | `apps/api/prisma/` | Planned (Phase 4) |
| Deterministic analytics engine | `apps/api/src/features/analytics/` | Planned (Phase 5) |
| React + Vite + Tailwind web client | `apps/web/` | Planned (Phase 6) |
| Saaras v4 Speech-to-Text pipeline | `apps/api/src/features/voice/` | Planned (Phase 7) |
| Bulbul v4 Flash Text-to-Speech pipeline | `apps/api/src/features/voice/` | Planned (Phase 8) |
| Budgets, savings goals & grounded Q&A | `apps/api/src/features/{budgets,goals,assistant}/` | Planned (Phase 9) |
| Vitest suite & cloud deployment | CI / Cloud hosts | Planned (Phase 10) |

---

## 2. High-Level System Architecture

Bachat Voice uses a **Backend-for-Frontend (BFF)** architecture. The React client never communicates directly with Sarvam AI or PostgreSQL — all sensitive credentials, AI calls, validation, and financial logic live strictly inside `apps/api`.

```mermaid
flowchart TD
    User["User (Text or Voice in Hindi / Hinglish / English)"]

    subgraph Client["apps/web — React + TypeScript + Vite + Tailwind"]
        UI["Dashboard & Confirmation UI"]
        Recorder["MediaRecorder Hook (max 28s)"]
        Player["WAV Audio Player"]
    end

    subgraph Server["apps/api — Node.js + Express + TypeScript"]
        API["REST API Layer (Routes + Controllers)"]
        ZodVal["Zod Validation Boundary"]
        Services["Feature Services (Expenses, Analytics, Budgets, Goals)"]
        SarvamLib["Sarvam AI Integration Layer (src/lib/sarvam.ts)"]
        DBClient["Prisma Client (src/lib/prisma.ts)"]
    end

    subgraph External["External Services"]
        STT["Sarvam Saaras v4 (Speech-to-Text)"]
        LLM["Sarvam 105B (NLP & Summarization)"]
        TTS["Sarvam Bulbul v4 Flash (Text-to-Speech)"]
        PG[("PostgreSQL (Decimal(12,2))")]
    end

    User --> UI
    User --> Recorder
    UI -->|"JSON over HTTPS"| API
    Recorder -->|"multipart/form-data"| API

    API --> ZodVal
    ZodVal --> Services

    Services --> SarvamLib
    SarvamLib -->|"POST /speech-to-text"| STT
    SarvamLib -->|"POST /v2/chat/completions"| LLM
    SarvamLib -->|"POST /text-to-speech"| TTS

    Services --> DBClient
    DBClient -->|"Parameterized SQL"| PG

    API -->|"Verified JSON + base64 WAV"| UI
    UI --> Player
```

### Architectural Boundaries
- **`apps/web` (Presentation):** Captures user text/audio, displays editable candidate transactions, renders deterministic analytics and charts, plays spoken audio replies.
- **`apps/api` (Trust Boundary & Orchestration):** Enforces env & request validation, calls Sarvam AI securely, validates untrusted LLM JSON, persists confirmed records, computes authoritative totals, and manages errors cleanly.
- **Sarvam AI (Language & Speech):** Translates speech to text, extracts candidate structured expenses from natural language, phrases grounded summaries, and synthesizes speech.
- **PostgreSQL (System of Record):** Stores confirmed financial transactions, budgets, and savings goals with exact decimal arithmetic.

---

## 3. End-to-End Request Flows

### Flow A: Voice-to-Confirmed-Expense (Core Product Loop)

Notice the mandatory **human-in-the-loop confirmation gate** — AI output is *never* written straight to PostgreSQL.

```mermaid
sequenceDiagram
    actor U as User
    participant W as React Frontend
    participant A as Express API
    participant STT as Saaras v4
    participant LLM as Sarvam 105B
    participant Z as Zod Validator
    participant DB as PostgreSQL

    U->>W: Hold/Tap Mic and speak expense (<28s)
    W->>A: POST /api/voice/transcribe (multipart audio)
    A->>STT: POST /speech-to-text (model=saaras:v4, mode=codemix)
    STT-->>A: transcript + language_code
    A-->>W: Return transcript (shown to user)

    W->>A: POST /api/expenses/extract ({ text: transcript })
    A->>LLM: POST /v2/chat/completions (prompt + IST date + text)
    LLM-->>A: Raw JSON string
    A->>Z: Strip code fences, JSON.parse, safeParse schema
    Z-->>A: Validated candidate transactions[]
    A-->>W: Candidate transactions (NOT saved yet)

    U->>W: Review, edit if needed, click Confirm & Save
    W->>A: POST /api/expenses/confirm (transactions + idempotencyKey)
    A->>Z: Re-validate confirmed payload
    A->>DB: prisma.$transaction(createMany)
    DB-->>A: Persisted Expense rows
    A-->>W: 201 Created + updated dashboard data
```

### Flow B: Deterministic Analytics & Spoken Summary

```mermaid
sequenceDiagram
    actor U as User
    participant W as React Frontend
    participant A as Express API
    participant DB as PostgreSQL
    participant LLM as Sarvam 105B
    participant TTS as Bulbul v4 Flash

    U->>W: Click "Speak Summary"
    W->>A: POST /api/voice/speak-summary ({ period: "week" })
    A->>DB: SQL SUM / GROUP BY (Asia/Kolkata date window)
    DB-->>A: Exact totals by category
    A->>LLM: Phrase verified JSON numbers into 1-2 Hinglish sentences
    LLM-->>A: Grounded summary text
    A->>TTS: POST /text-to-speech (bulbul:v4-flash, hi-IN, speaker)
    TTS-->>A: base64 WAV audio
    A-->>W: { text, audioBase64, mimeType: "audio/wav" }
    W->>U: Display exact text and play WAV audio
```

### Flow C: Grounded Conversational Q&A (Save More Money Track)

Instead of letting the LLM guess user spending, the backend uses a **RAG-lite grounding pattern**:
1. User asks: *"Is hafte sabse zyada paisa kahan kharch hua?"*
2. Backend queries PostgreSQL for the current week/month `analytics`, `budgets`, and `savingsGoals`.
3. Backend passes that read-only JSON snapshot into `sarvam-105b` with strict instructions to cite **only** numbers present in the context.
4. Response is returned as text (and optionally synthesized via `bulbul:v4-flash`).

---

## 4. Monorepo & Backend Layering

### Repository Layout

```text
bachat-voice/
├── .gitignore
├── README.md
├── docs/
│   ├── ROADMAP.md                # Step-by-step build & learning guide
│   └── ARCHITECTURE.md           # This document
└── apps/
    ├── api/                      # Node.js + Express + TypeScript backend
    │   ├── .env                  # Local secrets (gitignored)
    │   ├── .env.example          # Committed template
    │   ├── package.json
    │   ├── tsconfig.json
    │   ├── prisma/               # (Phase 4) schema.prisma, migrations/, seed.ts
    │   ├── scripts/
    │   │   ├── test-sarvam.ts    # (Implemented) SDK connectivity test
    │   │   └── test-extraction.ts# (Phase 2) Prompt regression test script
    │   └── src/
    │       ├── config/
    │       │   └── env.ts        # (Implemented) Zod-validated env vars
    │       ├── lib/
    │       │   ├── sarvam.ts     # (Implemented) Sarvam API client
    │       │   ├── prisma.ts     # (Phase 4) Singleton PrismaClient
    │       │   └── http-error.ts # (Phase 3) Typed HTTP error class
    │       ├── features/
    │       │   ├── expenses/     # extract, confirm, list, update, delete
    │       │   ├── voice/        # transcribe (STT) & speak-summary (TTS)
    │       │   ├── analytics/    # summary & daily aggregations
    │       │   ├── budgets/      # monthly & category budget limits
    │       │   ├── goals/        # savings goals & contributions
    │       │   └── assistant/    # grounded conversational Q&A
    │       ├── app.ts            # (Phase 3) Express app setup (testable)
    │       └── server.ts         # (Phase 3) Entry point calling app.listen()
    └── web/                      # (Phase 6) React + Vite + Tailwind frontend
        └── src/
            ├── components/       # Shared UI primitives
            ├── hooks/            # e.g., useVoiceRecorder.ts
            ├── lib/              # Typed API fetch wrapper & formatters
            ├── pages/            # Route-level pages (DashboardPage)
            └── features/
                └── expenses/     # api/, components/, types/
```

### Feature Module Layering Rule (`apps/api/src/features/<domain>/`)

Every backend feature separates responsibilities into clean, single-purpose files:

```text
HTTP Request → *.routes.ts → *.controller.ts → *.service.ts → *.parser.ts / Prisma / sarvam.ts
                                    ↓
                               *.schema.ts (Zod validation)
```

| File | Responsibility | Must NOT Do |
|---|---|---|
| `*.routes.ts` | Bind HTTP method + path + middleware (e.g., `multer`) | Contain business logic |
| `*.controller.ts` | Validate `req.body`/`req.query` with Zod, map to HTTP status codes | Call Prisma or Sarvam directly |
| `*.service.ts` | Orchestrate business rules, DB transactions, calculations | Import Express `req`/`res` |
| `*.schema.ts` | Define Zod runtime schemas & inferred TypeScript types | Perform side effects |
| `*.parser.ts` | Prompt construction, LLM call, defensive JSON extraction | Mutate database state |

### Why Separate `app.ts` from `server.ts`?
`app.ts` configures middleware and routes and exports the Express instance. `server.ts` only calls `app.listen(env.PORT)`. This allows integration tests (e.g., `supertest`) to test every endpoint without binding a network port.

---

## 5. Frontend Architecture

The React frontend (`apps/web`) follows a **feature-based layout** mirroring the backend:

- **State machine for expense entry:**
  `idle` → `recording` *(optional)* → `transcribing` → `extracting` → `reviewing` *(editable cards)* → `saving` → `success` / `error`.
- **Single source of truth for numbers:** The frontend formats backend-returned values using `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" })` and refreshes analytics immediately after confirm/edit/delete mutations.
- **Dev vs Production API routing:**
  - Local dev uses Vite's proxy (`/api` → `http://localhost:4000`), avoiding CORS friction.
  - Production sets `VITE_API_BASE_URL` to the deployed API URL inside `apps/web/src/lib/api.ts`.
- **Audio resilience:**
  - `useVoiceRecorder` checks `MediaRecorder.isTypeSupported(...)` across browsers, auto-stops at **28 seconds** (safely under Saaras v4's 30s REST limit), and always releases microphone tracks.
  - TTS playback always renders the exact summary text alongside the audio control so users can read even if audio is muted or blocked.

---

## 6. Sarvam AI Integration Layer

All Sarvam AI interactions are centralized behind `apps/api/src/lib/sarvam.ts` (and/or the official `sarvamai` SDK verified in `apps/api/scripts/test-sarvam.ts`).

| Capability | Endpoint | Model ID | Key Configuration | Architectural Notes |
|---|---|---|---|---|
| **NLP / Extraction & Q&A** | `POST /v2/chat/completions` | `sarvam-105b` | `temperature: 0.1`, `reasoning_effort: null` (for extraction), 20s timeout | Reasoning is ON by default on `sarvam-105b`; disabling it yields faster, cleaner JSON extraction. |
| **Speech-to-Text** | `POST /speech-to-text` | `saaras:v4` | `multipart/form-data`, `mode: "codemix"`, optional `language_code`, `keyterms`, 30s timeout | Hard 30-second REST clip cap. `keyterms` biases Indian expense terms (`rupaye`, `auto`, `UPI`, `Swiggy`, `Zomato`, etc.). |
| **Text-to-Speech** | `POST /text-to-speech` | `bulbul:v4-flash` | Explicit `model`, `language_code`, compatible v4 `speaker`, `text` ≤ 2,500 chars, 20s timeout | Omitting `model` falls back to an older version. Returns base64 WAV in `audios[0]`. |

### Authentication & Error Handling
- Every request authenticates with `api-subscription-key: env.SARVAM_API_KEY`.
- Calls enforce `AbortSignal.timeout(...)` so a hung upstream call never stalls the Node event loop.
- Errors are normalized into typed `HttpError` messages without leaking API keys or raw internal headers.
- Transient `429` / `5xx` errors can be retried once with a short backoff.

---

## 7. Data Architecture & Database Schema

PostgreSQL serves as the system of record, accessed via Prisma.

### Entity-Relationship Diagram (Target Schema)

```mermaid
erDiagram
    USER ||--o{ EXPENSE : "owns (post-MVP)"
    USER ||--o{ BUDGET : "sets (post-MVP)"
    USER ||--o{ SAVINGS_GOAL : "tracks (post-MVP)"

    USER {
        uuid id PK
        string email UK
        string name
        datetime createdAt
    }

    EXPENSE {
        uuid id PK
        decimal amount "Decimal(12,2)"
        string currency "INR"
        enum category "Food|Groceries|Transport|..."
        string description
        string merchant "nullable"
        enum paymentMethod "UPI|Cash|Card|BankTransfer|Unknown"
        date transactionDate "DATE (IST calendar)"
        string sourceText "original input, nullable"
        string idempotencyKey UK "duplicate guard, nullable"
        datetime createdAt
        datetime updatedAt
    }

    BUDGET {
        uuid id PK
        string month "YYYY-MM"
        enum category "nullable = overall monthly"
        decimal limitAmt "Decimal(12,2)"
        datetime createdAt
        datetime updatedAt
    }

    SAVINGS_GOAL {
        uuid id PK
        string name
        decimal targetAmt "Decimal(12,2)"
        decimal currentAmt "Decimal(12,2)"
        date targetDate "nullable"
        datetime createdAt
        datetime updatedAt
    }
```

### Indexing & Constraints Strategy
- `Expense(transactionDate)` — speeds up daily, weekly, and monthly range queries.
- `Expense(category, transactionDate)` — speeds up category breakdown aggregations.
- `Expense(idempotencyKey)` `@unique` — prevents duplicate records on double-click or network retry.
- `Budget(month, category)` `@@unique` — guarantees one budget limit per category per month.

---

## 8. REST API Contract

| Group | Method | Endpoint | Purpose |
|---|---|---|---|
| **System** | `GET` | `/api/health` | Liveness check |
| **Expenses** | `POST` | `/api/expenses/extract` | Parse natural language into candidate transactions (no DB write) |
| **Expenses** | `POST` | `/api/expenses/confirm` | Validate & atomically persist confirmed transactions |
| **Expenses** | `GET` | `/api/expenses` | List expenses (`?category=`, `?from=`, `?to=`, `?search=`) |
| **Expenses** | `PATCH` | `/api/expenses/:id` | Update a saved expense |
| **Expenses** | `DELETE` | `/api/expenses/:id` | Delete a saved expense |
| **Voice** | `POST` | `/api/voice/transcribe` | Upload audio (`multipart/form-data`), return `saaras:v4` transcript |
| **Voice** | `POST` | `/api/voice/speak-summary` | Generate grounded summary + `bulbul:v4-flash` WAV audio |
| **Analytics** | `GET` | `/api/analytics/summary` | Totals, count, top category, breakdown (`?period=today\|week\|month`) |
| **Analytics** | `GET` | `/api/analytics/daily` | Daily totals series for charts (`?days=7`) |
| **Budgets** | `GET` / `PUT` | `/api/budgets` | Fetch budgets with computed `spent` / `remaining` / `status`; upsert limit |
| **Goals** | `GET` / `POST` / `PATCH` | `/api/goals` | List, create, and update savings goal progress |
| **Assistant** | `POST` | `/api/assistant/ask` | Grounded Q&A over verified DB analytics, budgets, and goals |

---

## 9. Financial Data Integrity & Safeguards

1. **Deterministic Calculations:** All totals, averages, category shares, and budget percentages are calculated in PostgreSQL (`SUM`, `GROUP BY`) and TypeScript backend code — never by the LLM.
2. **Exact Monetary Precision:** Amounts use PostgreSQL `Decimal(12, 2)` and are serialized in JSON as fixed-precision strings (e.g., `"250.00"`) rather than trusting IEEE-754 floating-point arithmetic.
3. **Dual-Side Validation:** Zod validates both incoming HTTP payloads and LLM JSON output (rejecting negative amounts, missing descriptions, unknown categories, or malformed dates).
4. **Human-in-the-Loop Gate:** No AI-extracted transaction becomes a database record until the user explicitly reviews and confirms it.
5. **Timezone Consistency:** Relative dates (`"aaj"`, `"kal"`, `"yesterday"`) and period boundaries (`today`, `week`, `month`) are anchored to **`Asia/Kolkata`**, preventing UTC midnight off-by-one bugs.
6. **Atomic Batch Saves & Idempotency:** Multi-expense confirmations run inside `prisma.$transaction(...)` with optional `idempotencyKey` uniqueness to prevent partial writes or duplicate charges.

---

## 10. Security Architecture

- **Secret isolation:** `SARVAM_API_KEY` and `DATABASE_URL` exist strictly on the backend. Frontend env vars may only expose non-secret config like `VITE_API_BASE_URL`.
- **Repository protection:** `.gitignore` excludes `.env`, `.env.local`, `node_modules/`, `dist/`, `build/`, and temporary `uploads/`.
- **Startup validation:** `src/config/env.ts` rejects missing or placeholder keys immediately on boot.
- **Input & upload bounds:** Express JSON body limit (`1mb`) and `multer` memory limit (`10mb`) guard against oversized payloads.
- **CORS:** Restricted to `env.CLIENT_URL` in production.
- **SQL injection prevention:** All database operations use Prisma's parameterized queries.
- **Safe error responses:** Centralized error handler hides stack traces and internal upstream headers in production.
- **Future multi-tenant authorization:** When authentication is added, every query will be scoped with `where: { userId: req.user.id }`.

---

## 11. Deployment Topology

```mermaid
flowchart LR
    Browser["User Browser (HTTPS)"] --> Web["Vercel / Netlify (apps/web static build)"]
    Browser --> API["Render / Railway / Fly.io (apps/api Node server)"]
    API --> PG[("Managed PostgreSQL (Neon / Supabase)")]
    API --> Sarvam["Sarvam AI API (api.sarvam.ai)"]
```

### Environment Variable Matrix

| Variable | Service | Required | Description |
|---|---|---|---|
| `NODE_ENV` | API | Yes | `development` / `test` / `production` |
| `PORT` | API | Yes | HTTP server port (default `4000`) |
| `CLIENT_URL` | API | Yes | Allowed frontend origin for CORS |
| `SARVAM_API_KEY` | API | Yes | Sarvam AI subscription key |
| `DATABASE_URL` | API | Phase 4+ | PostgreSQL connection string |
| `VITE_API_BASE_URL` | Web | Prod only | Public URL of deployed `apps/api` (empty `""` locally to use Vite proxy) |

---

## 12. Future Evolution & Scalability

- **Multi-user Authentication:** Add `User` table, OAuth/JWT session middleware, and mandatory `userId` scoping on `Expense`, `Budget`, and `SavingsGoal`.
- **Streaming Voice (Longer Clips):** Upgrade from Saaras v4 REST (≤30s) to streaming WebSocket STT for continuous conversational expense logging.
- **Receipt OCR / Multimodal Capture:** Add photo-of-bill upload feeding into the exact same Zod validation + confirmation gate.
- **Recurring Expenses & Alerts:** Scheduled job checking upcoming bills and 80%/100% budget thresholds.
- **Observability:** Structured JSON logging (request ID, latency, Sarvam endpoint status — never logging raw audio or secrets) plus error tracking.

---

## 13. Key Architectural Decisions (ADRs)

| # | Decision | Rationale |
|---|---|---|
| 1 | **Monorepo (`apps/api` + `apps/web`)** | Single Git repo, clear separation of frontend/backend builds, simple hackathon workflow. |
| 2 | **BFF proxy for Sarvam AI** | Keeps `SARVAM_API_KEY` completely off the client and centralizes validation, timeouts, and retries. |
| 3 | **Human-in-the-loop confirmation** | Prevents misheard speech or LLM misreads from silently corrupting financial records. |
| 4 | **`Decimal(12, 2)` in PostgreSQL** | Eliminates JavaScript binary floating-point rounding bugs for currency calculations. |
| 5 | **Zod on every trust boundary** | Treats both HTTP client input and LLM-generated JSON as untrusted data. |
| 6 | **Saaras v4 REST (`codemix`) + 28s auto-stop** | Lowest complexity for short spoken expenses while handling Hinglish cleanly within the 30s API limit. |
| 7 | **Explicit `bulbul:v4-flash` model & speaker** | Avoids silent fallback to older TTS versions and ensures consistent conversational voice quality. |
| 8 | **Disable default reasoning for extraction** | Setting `reasoning_effort: null` on `sarvam-105b` cuts latency and prevents token exhaustion on structured JSON outputs. |
