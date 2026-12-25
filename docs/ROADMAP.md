# Bachat Voice — Detailed Build-It-Yourself Roadmap

A step-by-step, learn-by-building guide to take **Bachat Voice** from its current skeleton repository to a working, deployed, multilingual voice-first personal finance assistant powered by **Sarvam AI**.

This roadmap is written so you can **build every piece yourself**, understand *why* each decision is made, verify each step before moving on, and avoid the most common beginner and hackathon traps.

---

## Table of Contents

1. [Current Project Analysis](#1-current-project-analysis)
2. [Core Mental Model & Architecture](#2-core-mental-model--architecture)
3. [Golden Rules Before You Write Code](#3-golden-rules-before-you-write-code)
4. [Master Phase Overview](#4-master-phase-overview)
5. [Phase 0: Repository Hygiene & TypeScript Setup](#phase-0-repository-hygiene--typescript-setup)
6. [Phase 1: Environment Validation & First Sarvam 105B Call](#phase-1-environment-validation--first-sarvam-105b-call)
7. [Phase 2: Structured Expense Extraction & Prompt Engineering](#phase-2-structured-expense-extraction--prompt-engineering)
8. [Phase 3: Express REST API Backend (In-Memory First)](#phase-3-express-rest-api-backend-in-memory-first)
9. [Phase 4: PostgreSQL & Prisma Database Persistence](#phase-4-postgresql--prisma-database-persistence)
10. [Phase 5: Deterministic Financial Analytics Engine](#phase-5-deterministic-financial-analytics-engine)
11. [Phase 6: React + TypeScript + Tailwind Frontend](#phase-6-react--typescript--tailwind-frontend)
12. [Phase 7: Voice Input with Saaras v4 (Speech-to-Text)](#phase-7-voice-input-with-saaras-v4-speech-to-text)
13. [Phase 8: Voice Replies with Bulbul v4 Flash (Text-to-Speech)](#phase-8-voice-replies-with-bulbul-v4-flash-text-to-speech)
14. [Phase 9: Budgets, Savings Goals & Conversational Insights](#phase-9-budgets-savings-goals--conversational-insights)
15. [Phase 10: Testing, Security, Deployment & Demo Polish](#phase-10-testing-security-deployment--demo-polish)
16. [Appendix A: Sarvam AI API Cheat Sheet](#appendix-a-sarvam-ai-api-cheat-sheet)
17. [Appendix B: Troubleshooting Matrix](#appendix-b-troubleshooting-matrix)
18. [Appendix C: Suggested Git Commit Progression](#appendix-c-suggested-git-commit-progression)

---

## 1. Current Project Analysis

Based on a full audit of the repository right now:

### What Exists Today
- **`README.md`**: Complete product specification, problem statement, architecture diagram, Sarvam AI integration plan (`sarvam-105b`, `saaras:v4`, `bulbul:v4-flash`), target monorepo layout, data integrity rules, and testing/security strategy.
- **`apps/api/package.json`**: Initialized with `"type": "module"` and one dependency (`dotenv: ^18.0.10`). No `scripts` yet except the default placeholder `test`.
- **Empty directory scaffolding**:
  - `apps/api/scripts/`
  - `apps/api/src/config/`
  - `apps/api/src/lib/`
  - `apps/api/src/features/expenses/`
  - `apps/web/src/components/`
  - `apps/web/src/features/expenses/`
  - `apps/web/src/pages/`
- **`docs/ROADMAP.md`**: Created (empty before this guide).
- **Local runtime detected**: Node.js `v26.14.0`, npm `11.21.3`.

### What Is Missing (Gaps to Fix First)
| Missing Piece | Why It Matters |
|---|---|
| `.gitignore` | **Critical.** Without it, `node_modules/` and `.env` (containing your `SARVAM_API_KEY`) can be accidentally committed to Git. |
| `.env.example` | Documents required environment variables safely without exposing real secrets. |
| TypeScript & runner (`typescript`, `tsx`, `@types/node`) | Your `README.md` specifies TypeScript for both API and Web, but `apps/api` does not have them installed yet. |
| Backend packages (`express`, `zod`, `cors`, etc.) | Needed to build the REST API and validate AI/user data. |
| `apps/web/package.json` | The React + Vite frontend has folder stubs only; it has not been initialized yet. |
| Database layer (PostgreSQL + Prisma) | Not installed or configured yet. |
| Code / tests | No `.ts` or `.tsx` files exist yet. |

> **Good news:** Because the repo is clean and thoughtfully structured, you can build **vertically** — getting one end-to-end slice working at a time instead of wiring everything blindly at once.

---

## 2. Core Mental Model & Architecture

Before writing code, understand **one core rule** that separates reliable AI finance apps from fragile demos:

> **The AI understands language. Your backend owns the truth.**

```mermaid
flowchart LR
    U["User (Voice or Text)"] --> FE["React Frontend"]
    FE -->|POST /api/voice/transcribe| API["Express API"]
    API -->|multipart audio| STT["Sarvam Saaras v4 (STT)"]
    STT -->|transcript| API

    FE -->|POST /api/expenses/extract| API
    API -->|prompt + text| LLM["Sarvam 105B (NLP)"]
    LLM -->|raw JSON string| VAL["Zod Schema Validation"]
    VAL -->|candidate transactions| FE

    FE -->|"User reviews, edits & clicks Confirm"| API
    API -->|POST /api/expenses/confirm| DB[("PostgreSQL (Prisma)")]

    DB -->|SQL SUM / GROUP BY| MATH["Deterministic Analytics Engine"]
    MATH -->|verified numbers| FE
    MATH -->|verified numbers as context| LLM2["Sarvam 105B (Summary)"]
    LLM2 -->|reply text| TTS["Sarvam Bulbul v4 Flash (TTS)"]
    TTS -->|base64 WAV audio| FE
```

### Why Every Arrow Exists
1. **Saaras v4** only turns audio into text (e.g., `"Aaj maine 250 rupaye lunch pe kharch kiye"`).
2. **Sarvam 105B** only extracts *candidate* structured transactions from that text.
3. **Zod** verifies the AI output really matches your types (positive amount, valid category, real date) because LLMs can hallucinate fields or wrap JSON in markdown.
4. **User Confirmation** prevents a misheard `"₹2,500"` (instead of `"₹250"`) from silently corrupting the database.
5. **PostgreSQL + Prisma** stores confirmed transactions using exact decimal math (`Decimal(12, 2)`), never JavaScript floats.
6. **Deterministic Analytics** computes totals and budget usage with SQL/backend math — never asking the LLM to add numbers.
7. **Bulbul v4 Flash** speaks back the short, backend-verified summary.

---

## 3. Golden Rules Before You Write Code

1. **Vertical slices over perfection.** Build `Script -> API -> DB -> UI -> Voice -> TTS`. At the end of every phase, you have something runnable and testable.
2. **Keep secrets on the backend.** `SARVAM_API_KEY` lives *only* in `apps/api/.env`. Never put it in `apps/web/` or prefix it with `VITE_`.
3. **Never trust floating-point math for money.** In JS, `0.1 + 0.2 === 0.30000000000000004`. Store money in PostgreSQL as `Decimal(12, 2)` (or integer paise like `25050` for `₹250.50`) and convert carefully.
4. **Treat AI output like untrusted user input.** Always parse safely (`try/catch`) and validate with Zod before returning it to the UI or saving it.
5. **Use a single feature structure.** In `apps/api/src/features/<name>/`, keep files separated by job:
   - `*.schema.ts` — Zod shapes and inferred TypeScript types
   - `*.service.ts` — Business logic (calls Sarvam or Prisma; knows nothing about HTTP `req`/`res`)
   - `*.controller.ts` — Translates HTTP requests into service calls and sends HTTP responses
   - `*.routes.ts` — Maps URLs + HTTP methods to controller functions

---

## 4. Master Phase Overview

| Phase | Milestone | Key Concepts You Learn | Est. Time | Status |
|---:|---|---|---:|---|
| 0 | Hygiene & TypeScript setup | `.gitignore`, `.env`, ESM + TypeScript, `tsx` | 20 min | `[ ]` |
| 1 | Env config & first Sarvam 105B call | Zod env parsing, `fetch`, API auth headers | 30 min | `[ ]` |
| 2 | Structured expense extraction | Prompt engineering, JSON parsing, Zod validation | 1–1.5 hr | `[ ]` |
| 3 | Express REST API (in-memory) | Express 5/4 routing, controllers, error middleware | 1–1.5 hr | `[ ]` |
| 4 | PostgreSQL & Prisma persistence | Relational schemas, `Decimal`, migrations, seeding | 1.5–2 hr | `[ ]` |
| 5 | Deterministic analytics engine | SQL aggregation, grouping, `Asia/Kolkata` dates | 1 hr | `[ ]` |
| 6 | React + Vite + Tailwind frontend | Component architecture, state, confirm UX, charts | 2–3 hr | `[ ]` |
| 7 | Voice input (`saaras:v4`) | `MediaRecorder`, `multipart/form-data`, `multer` | 1.5 hr | `[ ]` |
| 8 | Voice output (`bulbul:v4-flash`) | Grounded summaries, base64 audio playback | 1 hr | `[ ]` |
| 9 | Budgets, savings goals & AI Q&A | Budget math, threshold alerts, RAG-lite grounding | 2 hr | `[ ]` |
| 10 | Tests, security, deploy & demo | Vitest, env deployment, README & demo script | 2 hr | `[ ]` |

> **Hackathon MVP Cutline:** Phases **0 → 8** give you the complete voice-in, confirm, persist, analytics, voice-out experience. Phase **9** makes your **"Save More Money"** track pitch stand out.

---

## Phase 0: Repository Hygiene & TypeScript Setup

### Goal
Protect your secrets, configure TypeScript cleanly for ESM (`"type": "module"`), and set up fast dev execution.

### What You Will Learn
- How `.gitignore` prevents leaking secrets and bloating Git.
- Why `.env.example` exists alongside `.env`.
- How Node ESM (`"type": "module"`) interacts with TypeScript and `tsx`.

### Files to Create
- `.gitignore` (at repository root)
- `apps/api/.env.example`
- `apps/api/.env` (local only — never committed)
- `apps/api/tsconfig.json`

### Step-by-Step

1. **Create root `.gitignore`** so Git never tracks `node_modules`, `.env`, build output, or logs:
   ```gitignore
   # Dependencies
   node_modules/

   # Environment / Secrets
   .env
   .env.local
   .env.*.local
   !.env.example

   # Build output
   dist/
   build/

   # OS / Editor
   .DS_Store
   *.log

   # Prisma generated files (if customized later)
   # apps/api/src/generated/

   # Temp uploads
   uploads/
   ```

2. **Install TypeScript dev tooling inside `apps/api`:**
   ```bash
   cd apps/api
   npm install -D typescript tsx @types/node
   ```
   - `typescript`: Type-checks your code (`tsc --noEmit`).
   - `tsx`: Runs `.ts` files directly in development without manual build steps.
   - `@types/node`: Gives TypeScript knowledge of `process.env`, `Buffer`, etc.

3. **Create `apps/api/tsconfig.json`:**
   ```json
   {
     "compilerOptions": {
       "target": "ES2022",
       "module": "NodeNext",
       "moduleResolution": "NodeNext",
       "rootDir": "./src",
       "outDir": "./dist",
       "strict": true,
       "esModuleInterop": true,
       "skipLibCheck": true,
       "resolveJsonModule": true,
       "sourceMap": true
     },
     "include": ["src/**/*"],
     "exclude": ["node_modules", "dist", "scripts"]
   }
   ```
   > **Concept check:** `"strict": true` catches null/undefined bugs early. With `"module": "NodeNext"`, relative imports inside `.ts` files use the `.js` extension (e.g. `import { env } from "./config/env.js"`).

4. **Create `apps/api/.env.example`:**
   ```env
   NODE_ENV=development
   PORT=4000
   CLIENT_URL=http://localhost:5173
   SARVAM_API_KEY=your_sarvam_api_key_here
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/bachat_voice?schema=public
   ```

5. **Copy to `.env` and fill in your real `SARVAM_API_KEY`:**
   ```bash
   cp apps/api/.env.example apps/api/.env
   ```

6. **Update `apps/api/package.json` scripts** as you progress:
   ```json
   "scripts": {
     "dev": "tsx watch src/server.ts",
     "build": "tsc",
     "start": "node dist/server.js",
     "typecheck": "tsc --noEmit",
     "test:sarvam": "tsx scripts/test-sarvam.ts"
   }
   ```

### Checkpoint
Run from repo root:
```bash
git status
```
Verify that `apps/api/.env` and `apps/api/node_modules/` **do NOT appear** in untracked files.

### Common Mistakes
- Creating `.env` *before* `.gitignore` and accidentally staging it with `git add .`.
- Forgetting `"typecheck"` — `tsx` runs TypeScript without full type checking, so run `npm run typecheck` regularly.

---

## Phase 1: Environment Validation & First Sarvam 105B Call

### Goal
Fail fast if environment variables are missing, build a reusable Sarvam HTTP client, and successfully call `sarvam-105b` from a standalone script.

### What You Will Learn
- Validating `process.env` at startup with Zod (fail-fast pattern).
- Making authenticated `POST` requests with Node's built-in `fetch` and `AbortSignal.timeout`.
- Understanding Sarvam's Chat Completions V2 request/response shape.

### Files to Create
- `apps/api/src/config/env.ts`
- `apps/api/src/lib/sarvam.ts`
- `apps/api/scripts/test-sarvam.ts`

### Step-by-Step

1. **Install `zod`:**
   ```bash
   cd apps/api
   npm install zod
   ```

2. **Create `apps/api/src/config/env.ts`:**
   ```ts
   import "dotenv/config";
   import { z } from "zod";

   const envSchema = z.object({
     NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
     PORT: z.coerce.number().int().positive().default(4000),
     CLIENT_URL: z.string().url().default("http://localhost:5173"),
     SARVAM_API_KEY: z.string().min(1, "SARVAM_API_KEY is required"),
     DATABASE_URL: z.string().min(1).optional(), // becomes required in Phase 4
   });

   const parsed = envSchema.safeParse(process.env);

   if (!parsed.success) {
     console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
     process.exit(1);
   }

   export const env = parsed.data;
   ```
   > **Why `safeParse`?** Instead of getting a confusing `undefined` crash 20 minutes later during a request, your app immediately tells you which variable is missing.

3. **Create `apps/api/src/lib/sarvam.ts`:**
   Wrap Sarvam API calls in one place so the rest of your app never hardcodes URLs or headers:
   ```ts
   import { env } from "../config/env.js";

   const SARVAM_BASE_URL = "https://api.sarvam.ai";

   export type ChatMessage = {
     role: "system" | "user" | "assistant";
     content: string;
   };

   type ChatCompletionResponse = {
     choices?: Array<{
       message?: { content?: string | null };
     }>;
   };

   export async function sarvamChat(options: {
     messages: ChatMessage[];
     temperature?: number;
     maxTokens?: number;
     reasoningEffort?: "low" | "medium" | "high" | null;
   }): Promise<string> {
     const response = await fetch(`${SARVAM_BASE_URL}/v2/chat/completions`, {
       method: "POST",
       headers: {
         "Content-Type": "application/json",
         "api-subscription-key": env.SARVAM_API_KEY,
       },
       body: JSON.stringify({
         model: "sarvam-105b",
         messages: options.messages,
         temperature: options.temperature ?? 0.1,
         max_tokens: options.maxTokens ?? 1024,
         // Turn reasoning off for fast, direct JSON extraction
         reasoning_effort: options.reasoningEffort ?? null,
         stream: false,
       }),
       signal: AbortSignal.timeout(20_000),
     });

     if (!response.ok) {
       const errorText = await response.text().catch(() => "Unknown error");
       throw new Error(`Sarvam Chat API error (${response.status}): ${errorText}`);
     }

     const data = (await response.json()) as ChatCompletionResponse;
     const content = data.choices?.[0]?.message?.content;

     if (!content) {
       throw new Error("Sarvam Chat API returned empty content");
     }

     return content;
   }
   ```
   > **Important Sarvam 105B detail:** Reasoning is enabled by default on `sarvam-105b`. For structured extraction, setting `reasoning_effort: null` and a low `temperature` (`0.1`) makes responses significantly faster and cleaner.

4. **Create `apps/api/scripts/test-sarvam.ts`:**
   ```ts
   import { sarvamChat } from "../src/lib/sarvam.js";

   async function main() {
     const reply = await sarvamChat({
       messages: [
         { role: "system", content: "You are Bachat Voice, a friendly Indian personal finance assistant." },
         { role: "user", content: "Namaste! Reply in one short Hinglish sentence confirming you are ready." },
       ],
     });
     console.log("Sarvam reply:\n", reply);
   }

   main().catch((err) => {
     console.error(err);
     process.exit(1);
   });
   ```

### Checkpoint
Run:
```bash
cd apps/api && npm run test:sarvam
```
You should see a single Hinglish reply printed in your terminal.

### Common Mistakes
- Using `Authorization: Bearer ...` when you can use Sarvam's native `api-subscription-key` header (keep it consistent across Chat, STT, and TTS).
- Logging `env.SARVAM_API_KEY` when debugging. Never log secrets.

### Practice Challenge
Add a retry helper (1 retry on HTTP `429` or `5xx` with a short delay) inside `sarvamChat` so transient network hiccups don't break a live demo.

---

## Phase 2: Structured Expense Extraction & Prompt Engineering

### Goal
Turn messy Hindi, Hinglish, and English sentences into **strictly validated** candidate transactions (including multiple expenses per sentence and relative dates like `"aaj"` / `"yesterday"`).

### What You Will Learn
- Designing strict Zod schemas for financial inputs.
- Prompt engineering for deterministic JSON extraction.
- Safely stripping markdown code fences (` ```json ... ``` `) before `JSON.parse`.
- Handling ambiguous or non-expense inputs gracefully.

### Files to Create
- `apps/api/src/features/expenses/expense.schema.ts`
- `apps/api/src/features/expenses/expense.parser.ts`
- `apps/api/scripts/test-extraction.ts`

### Step-by-Step

1. **Define canonical categories & Zod schemas (`expense.schema.ts`):**
   ```ts
   import { z } from "zod";

   export const EXPENSE_CATEGORIES = [
     "Food",
     "Groceries",
     "Transport",
     "Bills",
     "Shopping",
     "Health",
     "Entertainment",
     "Education",
     "Rent",
     "Other",
   ] as const;

   export const expenseCategorySchema = z.enum(EXPENSE_CATEGORIES);

   export const extractedTransactionSchema = z.object({
     // Keep amount as a normalized string with 2 decimals, or positive finite number
     amount: z.coerce.number().positive().max(10_000_000),
     currency: z.literal("INR").default("INR"),
     category: expenseCategorySchema.default("Other"),
     description: z.string().trim().min(1).max(160),
     // YYYY-MM-DD in Asia/Kolkata
     transactionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
     merchant: z.string().trim().max(80).nullable().optional(),
     paymentMethod: z.enum(["UPI", "Cash", "Card", "BankTransfer", "Unknown"]).default("Unknown"),
   });

   export const extractionResultSchema = z.object({
     transactions: z.array(extractedTransactionSchema),
     notes: z.string().max(300).optional(),
     needsClarification: z.boolean().default(false),
   });

   export type ExtractedTransaction = z.infer<typeof extractedTransactionSchema>;
   export type ExtractionResult = z.infer<typeof extractionResultSchema>;
   ```

2. **Build the extraction helper (`expense.parser.ts`):**
   - Pass **today's date in `Asia/Kolkata`** into the system prompt so `"aaj"` and `"kal"` / `"yesterday"` resolve to real calendar dates.
   - Instruct the model to return **only raw JSON** matching the exact keys.
   - Extract JSON defensively (strip markdown fences or slice between the first `{` and last `}`).
   - Validate with `extractionResultSchema.safeParse()`.

   ```ts
   import { sarvamChat } from "../../lib/sarvam.js";
   import { EXPENSE_CATEGORIES, extractionResultSchema, type ExtractionResult } from "./expense.schema.js";

   export function getTodayIST(): string {
     return new Intl.DateTimeFormat("en-CA", {
       timeZone: "Asia/Kolkata",
       year: "numeric",
       month: "2-digit",
       day: "2-digit",
     }).format(new Date());
   }

   function extractJsonObject(raw: string): string {
     const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
     const candidate = (fenced ? fenced[1] : raw).trim();
     const start = candidate.indexOf("{");
     const end = candidate.lastIndexOf("}");
     if (start === -1 || end === -1 || end <= start) {
       throw new Error("Model output did not contain a JSON object");
     }
     return candidate.slice(start, end + 1);
   }

   export async function extractExpensesFromText(text: string): Promise<ExtractionResult> {
     const today = getTodayIST();

     const systemPrompt = `You are a financial expense extraction engine for an Indian personal finance app.
Today's date (Asia/Kolkata) is ${today}.

Extract all personal expenses mentioned in the user's message (English, Hindi, Hinglish, or other Indian languages).
Return ONLY valid JSON with this exact shape:
{
  "transactions": [
    {
      "amount": 250,
      "currency": "INR",
      "category": "Food",
      "description": "Lunch",
      "transactionDate": "${today}",
      "merchant": null,
      "paymentMethod": "Unknown"
    }
  ],
  "needsClarification": false,
  "notes": ""
}

Rules:
- Allowed categories: ${EXPENSE_CATEGORIES.join(", ")}.
- Allowed paymentMethod: UPI, Cash, Card, BankTransfer, Unknown.
- Resolve relative dates ("aaj", "today", "kal", "yesterday") relative to ${today}.
- If an expense has NO clear amount, do NOT invent one; set "needsClarification": true and explain briefly in "notes".
- If there are multiple expenses, include each as a separate object in "transactions".
- Descriptions should be short, clean, and capitalized (e.g., "Auto ride", "Groceries").
- Never calculate totals or invent fields.`;

     const raw = await sarvamChat({
       messages: [
         { role: "system", content: systemPrompt },
         { role: "user", content: text },
       ],
       temperature: 0.1,
     });

     const jsonString = extractJsonObject(raw);
     const parsedJson: unknown = JSON.parse(jsonString);
     const validated = extractionResultSchema.safeParse(parsedJson);

     if (!validated.success) {
       throw new Error(`Invalid extraction format: ${validated.error.message}`);
     }

     return validated.data;
   }
   ```

3. **Write a quick test script (`apps/api/scripts/test-extraction.ts`):**
   Test **at least 6 realistic sentences**:
   - Single English: `"I spent 500 rupees on groceries."`
   - Multi Hinglish: `"Aaj maine 250 rupaye lunch pe aur 120 rupaye auto mein kharch kiye."`
   - Relative date: `"Yesterday I paid 1200 for electricity bill via GPay."`
   - Hindi Devanagari: `"आज सुबह 40 रुपये की चाय और 60 रुपये का नाश्ता किया।"`
   - Missing amount: `"I bought vegetables today."` → expect `needsClarification: true`
   - Not an expense: `"Hello, how are you?"` → expect `transactions: []`

### Checkpoint
Run `npx tsx scripts/test-extraction.ts` and inspect every output. Tighten the system prompt until all 6 cases parse cleanly with zero Zod errors.

### Practice Challenge
Notice `"kal"` in Hindi can mean *yesterday* or *tomorrow* depending on verb tense (`"kal diya"` vs `"kal dunga"`). Test it and refine your prompt!

---

## Phase 3: Express REST API Backend (In-Memory First)

### Goal
Turn your extraction logic into a clean REST API with proper layering, CORS, validation, and error handling — using an in-memory array first so you can test the entire API contract *before* introducing PostgreSQL.

### What You Will Learn
- Separation of `app.ts` (Express config) vs `server.ts` (listening on a port) — makes testing easy later.
- Express middleware pipeline: `cors` → `express.json` → routes → `404` → centralized error handler.
- Designing clean REST endpoints for a **human-in-the-loop AI workflow**.

### Planned API Contract
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Check server liveness |
| `POST` | `/api/expenses/extract` | Send `{ text }`, get candidate transactions (does **not** save!) |
| `POST` | `/api/expenses/confirm` | Save user-confirmed transactions array |
| `GET` | `/api/expenses` | List saved expenses (supports `?category=`, `?from=`, `?to=`, `?search=`) |
| `PATCH` | `/api/expenses/:id` | Edit an expense |
| `DELETE` | `/api/expenses/:id` | Delete an expense |

### Step-by-Step

1. **Install Express and CORS:**
   ```bash
   cd apps/api
   npm install express cors
   npm install -D @types/express @types/cors
   ```

2. **Create `apps/api/src/lib/http-error.ts`** (tiny custom error class with `statusCode`).
3. **Create `apps/api/src/features/expenses/expense.service.ts`:**
   - Implement `extract()`, `confirmMany()`, `list(filters)`, `update(id, patch)`, `remove(id)`.
   - Temporarily store expenses in a `Map<string, ExpenseRecord>` using `crypto.randomUUID()`.
   - In Phase 4, you will swap **only the inside of this file** to use Prisma!
4. **Create `apps/api/src/features/expenses/expense.controller.ts`:**
   - Validate `req.body` and `req.query` with Zod.
   - Call `expenseService.*`.
   - Return appropriate status codes (`200`, `201`, `204`, `400`, `404`).
5. **Create `apps/api/src/features/expenses/expense.routes.ts`:**
   - Mount each handler on an Express `Router()`.
6. **Create `apps/api/src/app.ts`:**
   - `app.use(cors({ origin: env.CLIENT_URL }))`
   - `app.use(express.json({ limit: "1mb" }))`
   - `app.get("/api/health", (_req, res) => res.json({ status: "ok" }))`
   - `app.use("/api/expenses", expenseRouter)`
   - Centralized error middleware: never leak `err.stack` or API keys in production responses.
7. **Create `apps/api/src/server.ts`:**
   - Import `env` and `app`, call `app.listen(env.PORT, ...)`.

### Checkpoint
Start the server (`npm run dev`) and test with `curl`:
```bash
# 1. Health
curl http://localhost:4000/api/health

# 2. Extract candidate transactions
curl -X POST http://localhost:4000/api/expenses/extract \
  -H "Content-Type: application/json" \
  -d '{"text":"Aaj 250 lunch aur 120 auto pe kharch kiye"}'

# 3. Confirm one transaction
curl -X POST http://localhost:4000/api/expenses/confirm \
  -H "Content-Type: application/json" \
  -d '{"transactions":[{"amount":250,"currency":"INR","category":"Food","description":"Lunch","transactionDate":"2026-12-25","paymentMethod":"UPI"}]}'

# 4. List saved expenses
curl http://localhost:4000/api/expenses
```

### Common Mistakes
- Forgetting `express.json()` so `req.body` is `undefined`.
- Returning `200 OK` on validation errors instead of `400 Bad Request` with clear field errors.
- Putting `fetch("https://api.sarvam.ai/...")` directly inside the controller instead of the service/lib layer.

---

## Phase 4: PostgreSQL & Prisma Database Persistence

### Goal
Replace the temporary in-memory `Map` with **PostgreSQL** managed by **Prisma**, using exact decimal precision for currency and idempotency to prevent duplicate saves.

### What You Will Learn
- Modeling relational financial data with `Decimal(12, 2)`.
- Running Prisma migrations (`prisma migrate dev`).
- Seeding realistic demo data so your dashboard looks great immediately.
- Preventing double-submit duplicates with an `idempotencyKey`.

### Choose a PostgreSQL Database
Pick whichever is fastest for you:
- **Option A (Cloud, zero local setup):** Free Postgres on Neon or Supabase — copy the `DATABASE_URL` into `apps/api/.env`.
- **Option B (Local Docker):**
  ```bash
  docker run --name bachat-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=bachat_voice -p 5432:5432 -d postgres:16
  ```

### Step-by-Step

1. **Install Prisma:**
   ```bash
   cd apps/api
   npm install @prisma/client
   npm install -D prisma
   npx prisma init
   ```

2. **Design `apps/api/prisma/schema.prisma`:**
   ```prisma
   generator client {
     provider = "prisma-client-js"
   }

   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }

   enum ExpenseCategory {
     Food
     Groceries
     Transport
     Bills
     Shopping
     Health
     Entertainment
     Education
     Rent
     Other
   }

   enum PaymentMethod {
     UPI
     Cash
     Card
     BankTransfer
     Unknown
   }

   model Expense {
     id              String          @id @default(uuid())
     amount          Decimal         @db.Decimal(12, 2)
     currency        String          @default("INR")
     category        ExpenseCategory
     description     String
     merchant        String?
     paymentMethod   PaymentMethod   @default(Unknown)
     transactionDate DateTime        @db.Date
     sourceText      String?
     idempotencyKey  String?         @unique
     createdAt       DateTime        @default(now())
     updatedAt       DateTime        @updatedAt

     @@index([transactionDate])
     @@index([category, transactionDate])
   }

   model Budget {
     id         String           @id @default(uuid())
     month      String           // Format: "YYYY-MM"
     category   ExpenseCategory? // null = overall monthly budget
     limitAmt   Decimal          @db.Decimal(12, 2)
     createdAt  DateTime         @default(now())
     updatedAt  DateTime         @updatedAt

     @@unique([month, category])
   }

   model SavingsGoal {
     id         String   @id @default(uuid())
     name       String
     targetAmt  Decimal  @db.Decimal(12, 2)
     currentAmt Decimal  @default(0) @db.Decimal(12, 2)
     targetDate DateTime? @db.Date
     createdAt  DateTime @default(now())
     updatedAt  DateTime @updatedAt
   }
   ```
   > **Note on `idempotencyKey`:** If the user double-clicks "Confirm" or the network retries, the `@unique` constraint prevents saving the same expense twice.

3. **Run your first migration:**
   ```bash
   npx prisma migrate dev --name init_bachat_voice
   ```

4. **Create `apps/api/src/lib/prisma.ts`** (single shared `PrismaClient` instance).
5. **Create `apps/api/prisma/seed.ts`** with 15–20 realistic Indian expenses spread across the current month and week (chai, lunch, auto, Zepto groceries, electricity bill, metro card, etc.) so analytics work immediately.
6. **Swap `expense.service.ts`** to read/write through `prisma.expense`.
   - Convert Prisma `Decimal` to string (`expense.amount.toFixed(2)`) in API JSON responses so precision is preserved.
   - Make `confirmMany()` use `prisma.$transaction(...)` so either all confirmed items in a batch save cleanly or none do.

### Checkpoint
- Restart `npm run dev` — confirm previously saved expenses **persist across restarts**.
- Open `npx prisma studio` to visually browse your tables.

### Common Mistakes
- Using `Float` instead of `Decimal @db.Decimal(12, 2)`.
- Calling `new PrismaClient()` inside every request handler (exhausts DB connections).
- Forgetting to handle unique constraint errors (`P2002`) cleanly when testing `idempotencyKey`.

---

## Phase 5: Deterministic Financial Analytics Engine

### Goal
Compute **exact, authoritative** spending totals, category breakdowns, and daily/weekly/monthly trends using PostgreSQL aggregations — zero LLM arithmetic.

### What You Will Learn
- `prisma.expense.aggregate()` and `prisma.expense.groupBy()`.
- Avoiding timezone off-by-one bugs (`Asia/Kolkata` vs UTC).
- Designing a single summary payload tailored for both UI charts and AI voice replies.

### Files to Create
- `apps/api/src/features/analytics/analytics.service.ts`
- `apps/api/src/features/analytics/analytics.controller.ts`
- `apps/api/src/features/analytics/analytics.routes.ts`

### Endpoints to Add
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/analytics/summary?period=today\|week\|month` | Total spent, count, top category, category breakdown, comparison vs previous period |
| `GET` | `/api/analytics/daily?days=7` | Daily spending array for a bar/area chart |

### Implementation Tips
1. Compute `startDate` and `endDate` using a helper based on `Asia/Kolkata` calendar dates (`YYYY-MM-DD`).
2. Use `prisma.expense.groupBy({ by: ["category"], where, _sum: { amount: true }, _count: { _all: true } })`.
3. Convert every `Decimal` safely using `Number(val.toFixed(2))` *only* for display/charting, or return `"1250.00"` strings for authoritative values.
4. Sort `byCategory` descending so the UI and voice summary naturally highlight the top spending category first.

### Checkpoint
Verify with a calculator against your seeded rows:
- Does `sum(byCategory.total)` **exactly equal** `totalSpent`?
- Does `today <= week <= month` hold true?

---

## Phase 6: React + TypeScript + Tailwind Frontend

### Goal
Build a fast, clean, mobile-friendly web UI for the core loop: **Enter Expense → Review & Edit Candidates → Confirm & Save → See History & Analytics**.

### What You Will Learn
- Bootstrapping Vite + React + TypeScript + Tailwind CSS.
- Using Vite's dev proxy so `/api/*` calls avoid CORS pain in local dev.
- Managing async UI states (`idle`, `extracting`, `reviewing`, `saving`, `error`).
- Designing trustworthy AI UX (editable confirmation cards before commit).

### Step-by-Step

1. **Scaffold `apps/web`:**
   ```bash
   cd apps/web
   npm create vite@latest . -- --template react-ts
   npm install
   npm install lucide-react recharts
   ```
   > **Note:** Check whether `create-vite` warns about the existing `src/` directory; if so, generate into a temp folder or allow merging carefully so you keep your planned folder structure (`components/`, `features/expenses/`, `pages/`).

2. **Add Tailwind CSS** (follow the official Vite plugin install for Tailwind v4: `npm install tailwindcss @tailwindcss/vite`).

3. **Configure Vite proxy (`apps/web/vite.config.ts`):**
   ```ts
   import { defineConfig } from "vite";
   import react from "@vitejs/plugin-react";
   import tailwindcss from "@tailwindcss/vite";

   export default defineConfig({
     plugins: [react(), tailwindcss()],
     server: {
       port: 5173,
       proxy: {
         "/api": {
           target: "http://localhost:4000",
           changeOrigin: true,
         },
       },
     },
   });
   ```

4. **Organize `apps/web/src/`:**
   - `lib/api.ts` — Tiny typed `fetch` wrapper (parses errors nicely).
   - `features/expenses/types/expense.ts` — Shared TypeScript types matching backend API JSON.
   - `features/expenses/api/expensesApi.ts` — Functions for `extractExpenses`, `confirmExpenses`, `fetchExpenses`, `updateExpense`, `deleteExpense`, `fetchSummary`.
   - `features/expenses/components/`:
     - `ExpenseInputBar.tsx` — Text input + Submit button + (in Phase 7) Mic button!
     - `ConfirmationList.tsx` — Editable candidate cards with Amount, Category dropdown, Description, Date, Payment Method, Remove button, and **Confirm & Save** button.
     - `ExpenseTable.tsx` — Saved transactions with category filter, date filter, search, inline edit, and delete.
     - `AnalyticsCards.tsx` — Total Today / This Week / This Month / Top Category cards.
     - `CategoryChart.tsx` — Recharts Bar/Pie chart of category spending.
   - `pages/DashboardPage.tsx` — Ties everything together cleanly.

5. **Design for trust & clarity:**
   - Format currency in Indian locale: `new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount)`.
   - Never disable editing on AI-extracted fields — let users fix `"2500"` → `"250"` in one click.
   - Show clear empty states ("No expenses yet — try typing or speaking your first expense!").

### Checkpoint
Open `http://localhost:5173`:
- Type `"Aaj 250 lunch aur 120 auto"` → verify 2 editable candidate cards appear.
- Change `"Lunch"` amount to `"260"` → click **Confirm & Save**.
- Verify both transactions appear in history, analytics update immediately, and refreshing the page keeps them.

---

## Phase 7: Voice Input with Saaras v4 (Speech-to-Text)

### Goal
Let users press a **Record** button, speak in Hindi, Hinglish, or English (up to 30 seconds), transcribe it via **Saaras v4**, and feed the transcript directly into your existing extraction pipeline.

### What You Will Learn
- Capturing microphone audio in the browser with `MediaRecorder`.
- Uploading binary files with `FormData` to Express using `multer` (in memory).
- Calling Sarvam's `POST /speech-to-text` REST API using `multipart/form-data`.
- Using `mode: "codemix"` and `keyterms` for better Hinglish & Indian merchant recognition.

### Step-by-Step (Backend)

1. **Install `multer`:**
   ```bash
   cd apps/api
   npm install multer
   npm install -D @types/multer
   ```

2. **Add `sarvamTranscribeAudio()` to `apps/api/src/lib/sarvam.ts`:**
   ```ts
   export async function sarvamTranscribeAudio(options: {
     audioBuffer: Buffer;
     filename: string;
     mimeType: string;
     languageCode?: string;
     mode?: "transcribe" | "translate" | "verbatim" | "translit" | "codemix";
   }): Promise<{ transcript: string; languageCode?: string }> {
     const form = new FormData();
     const blob = new Blob([options.audioBuffer], { type: options.mimeType });
     form.append("file", blob, options.filename);
     form.append("model", "saaras:v4");
     form.append("mode", options.mode ?? "codemix");

     if (options.languageCode) {
       form.append("language_code", options.languageCode);
     }

     // Bias recognition toward common Indian expense words
     form.append(
       "keyterms",
       JSON.stringify(["rupaye", "rupees", "auto", "chai", "UPI", "GPay", "PhonePe", "Swiggy", "Zomato", "Zepto", "Blinkit"])
     );

     const response = await fetch(`${SARVAM_BASE_URL}/speech-to-text`, {
       method: "POST",
       headers: {
         // Do NOT manually set Content-Type; fetch sets the multipart boundary!
         "api-subscription-key": env.SARVAM_API_KEY,
       },
       body: form,
       signal: AbortSignal.timeout(30_000),
     });

     if (!response.ok) {
       const errorText = await response.text().catch(() => "Unknown error");
       throw new Error(`Sarvam STT error (${response.status}): ${errorText}`);
     }

     const data = (await response.json()) as { transcript?: string; language_code?: string };
     if (!data.transcript) {
       throw new Error("Sarvam STT returned an empty transcript");
     }

     return { transcript: data.transcript, languageCode: data.language_code };
   }
   ```

3. **Create `POST /api/voice/transcribe`:**
   - Use `multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } })`.
   - Accept single file field `"audio"`.
   - Return `{ transcript, languageCode }`.
   - *(Optional bonus endpoint)* `POST /api/voice/log-expense` that transcribes **and** runs `extractExpensesFromText()` in one round trip!

### Step-by-Step (Frontend)

1. **Create a custom hook `apps/web/src/hooks/useVoiceRecorder.ts`:**
   - Request mic via `navigator.mediaDevices.getUserMedia({ audio: true })`.
   - Create `new MediaRecorder(stream, { mimeType })` (pick `audio/webm;codecs=opus` if supported, else fallback to browser default).
   - Auto-stop at **28 seconds** (safely under Saaras v4's 30-second REST API limit!).
   - Stop all tracks on `stream` when done so the browser mic indicator turns off.
   - Return `{ isRecording, durationSec, startRecording, stopRecording, error }`.
2. **Wire the Mic button into `ExpenseInputBar.tsx`:**
   - Show recording timer while active.
   - Upload blob with `FormData` to `/api/voice/transcribe`.
   - Populate the transcript into the text box (so the user sees *what was heard*!) and auto-trigger `/api/expenses/extract`.

### Checkpoint
Speak aloud: *"Aaj maine 180 rupaye Swiggy pe aur 60 rupaye auto mein kharch kiye."*
Verify:
- Transcript appears accurately in the input box.
- Two editable candidate cards appear.
- Confirming saves both to PostgreSQL.

### Common Mistakes
- Manually setting `"Content-Type": "multipart/form-data"` in `fetch` (breaks the boundary string!).
- Forgetting to stop microphone tracks (`stream.getTracks().forEach(t => t.stop())`).
- Testing on Safari vs Chrome with hardcoded `audio/webm` — always check `MediaRecorder.isTypeSupported(...)`.

---

## Phase 8: Voice Replies with Bulbul v4 Flash (Text-to-Speech)

### Goal
Let users hear their spending summary spoken naturally in Hindi/Hinglish/English using **Bulbul v4 Flash**.

### What You Will Learn
- Grounding LLM responses strictly in verified database numbers (zero hallucination).
- Calling Sarvam's `POST /text-to-speech` API with explicit model, language, and speaker.
- Decoding base64 WAV audio cleanly in the browser.

### Step-by-Step

1. **Add `sarvamTextToSpeech()` to `apps/api/src/lib/sarvam.ts`:**
   ```ts
   export async function sarvamTextToSpeech(options: {
     text: string;
     languageCode?: string;
     speaker?: string;
     pace?: number;
   }): Promise<string> {
     const response = await fetch(`${SARVAM_BASE_URL}/text-to-speech`, {
       method: "POST",
       headers: {
         "Content-Type": "application/json",
         "api-subscription-key": env.SARVAM_API_KEY,
       },
       body: JSON.stringify({
         text: options.text.slice(0, 2500),
         model: "bulbul:v4-flash", // Always pass explicitly!
         language_code: options.languageCode ?? "hi-IN",
         speaker: options.speaker ?? "kavya_hi_conversational",
         pace: options.pace ?? 1.0,
         speech_sample_rate: 22050,
       }),
       signal: AbortSignal.timeout(20_000),
     });

     if (!response.ok) {
       const errorText = await response.text().catch(() => "Unknown error");
       throw new Error(`Sarvam TTS error (${response.status}): ${errorText}`);
     }

     const data = (await response.json()) as { audios?: string[] };
     const audioBase64 = data.audios?.[0];
     if (!audioBase64) {
       throw new Error("Sarvam TTS returned no audio");
     }
     return audioBase64;
   }
   ```
   > **Important:** Omitting `model` defaults to an older Bulbul version — always pass `"bulbul:v4-flash"` explicitly and use a compatible `v4` persona `speaker` ID from the Sarvam docs.

2. **Create `POST /api/voice/speak-summary`:**
   - Read verified numbers from `analyticsService.getSummary(period)`.
   - Either construct a deterministic template sentence **or** ask `sarvam-105b` to phrase those exact JSON numbers into 1–2 friendly Hinglish sentences (forbidding it from inventing any number).
   - Call `sarvamTextToSpeech()` and return `{ text, audioBase64, mimeType: "audio/wav" }`.

3. **Play audio in React:**
   ```ts
   function playBase64Wav(base64: string) {
     const audio = new Audio(`data:audio/wav;base64,${base64}`);
     return audio.play();
   }
   ```
   Add a **"Speak Summary"** button right beside your Analytics cards, plus a visual speaking indicator and fallback text display if audio fails or is muted.

### Checkpoint
Click **Speak Summary** → you see the exact verified Hinglish sentence *and* hear it spoken aloud with `bulbul:v4-flash`.

---

## Phase 9: Budgets, Savings Goals & Conversational Insights

### Goal
Deliver the **Save More Money** track features: monthly & category budgets, savings goals, threshold alerts, and a voice-friendly Q&A assistant grounded in real user data.

### Features to Build
1. **Budgets API & UI (`/api/budgets`):**
   - Set an overall monthly budget (e.g., `₹25,000`) and category limits (e.g., Food `₹6,000`).
   - Backend computes `spent`, `remaining`, `percentUsed`, and `status` (`"ok" | "warning" (>=80%) | "exceeded" (>=100%)`).
   - Render progress bars in the dashboard.
2. **Savings Goals API & UI (`/api/goals`):**
   - Create goals (e.g., *"Emergency Fund — ₹50,000"*), log contributions, show percentage & target date.
3. **Grounded Conversational Assistant (`POST /api/assistant/ask`):**
   - User asks: *"Is hafte sabse zyada paisa kahan kharch hua?"* or *"How much Food budget is left?"*
   - Backend fetches `summary + budgets + goals` from PostgreSQL first.
   - Injects that JSON as read-only context into `sarvam-105b`.
   - Returns `{ answerText, audioBase64? }` so the assistant can *both* display and speak actionable saving tips.

### Checkpoint
Ask a question via voice or text and confirm every single rupee figure mentioned by the assistant matches your dashboard.

---

## Phase 10: Testing, Security, Deployment & Demo Polish

### Goal
Make the project reliable, safe, deployed, and ready to impress during a live hackathon demo.

### 1. Automated Testing (`vitest`)
```bash
cd apps/api
npm install -D vitest supertest @types/supertest
```
Prioritize **high-value tests**:
- **Schema tests:** Negative amounts rejected, invalid category rejected, valid multi-transaction passes.
- **Parser tests:** Markdown-fenced JSON stripped properly; missing amount sets `needsClarification: true`.
- **Financial math tests:** Decimal precision (`0.10 + 0.20 = 0.30`), category totals match overall total, budget `80%` / `100%` alerts trigger accurately.
- **API tests:** `/api/health` returns `200`, invalid `POST /api/expenses/confirm` returns `400`.

### 2. Security Checklist
- [ ] `.env` is ignored by Git and never appeared in `git log`.
- [ ] `SARVAM_API_KEY` does not appear anywhere in `apps/web/`.
- [ ] CORS restricts origins to `CLIENT_URL` in production.
- [ ] File upload size limit (10 MB) enforced on `/api/voice/transcribe`.
- [ ] Error responses hide stack traces and raw secret headers in production.
- [ ] All DB queries go through Prisma (parameterized, safe from SQL injection).

### 3. Deployment Plan
| Layer | Simple Free/Fast Option | Key Env Vars |
|---|---|---|
| Database | Neon or Supabase (PostgreSQL) | `DATABASE_URL` |
| Backend API | Render / Railway / Fly.io | `PORT`, `CLIENT_URL`, `SARVAM_API_KEY`, `DATABASE_URL`, `NODE_ENV=production` |
| Frontend Web | Vercel / Netlify | `VITE_API_BASE_URL` (your deployed API URL) |

> Remember in `apps/web/src/lib/api.ts`: use `const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";` so local dev keeps using the Vite proxy (`""`) and production points to your deployed API.

### 4. Final Polish & 2–3 Minute Hackathon Demo Script
1. **Update `README.md`:** Flip feature statuses from `Planned` to `Implemented` only for features that are truly working.
2. **Pre-seed realistic data** before the demo.
3. **Demo flow:**
   - **0:00–0:20:** Problem (manual expense tracking fails in Hinglish/Indian daily life).
   - **0:20–0:55:** Click Mic → speak *"Aaj maine 250 rupaye lunch pe aur 120 rupaye auto mein kharch kiye"* → show `saaras:v4` transcript → show 2 editable `sarvam-105b` cards.
   - **0:55–1:15:** Fix one value briefly (proving human-in-the-loop safety) → click **Confirm & Save**.
   - **1:15–1:50:** Dashboard updates live with deterministic Postgres math + budget progress bar turns amber/red.
   - **1:50–2:20:** Click **Speak Summary** → hear `bulbul:v4-flash` read the verified summary in Hinglish.
   - **2:20–2:40:** Ask *"Main mahine mein kaise bachaoon?"* → grounded saving advice.

### 5. Post-Hackathon: Auth Readiness
When moving beyond a single-user MVP, add a `User` model in Prisma, add `userId` foreign keys to `Expense`, `Budget`, and `SavingsGoal`, hash passwords or use OAuth/JWT, and scope every query with `where: { userId: req.user.id }`.

---

## Appendix A: Sarvam AI API Cheat Sheet

All three endpoints use the header: `api-subscription-key: <YOUR_SARVAM_API_KEY>`

| Capability | Method & URL | Model ID | Key Parameters | Gotcha |
|---|---|---|---|---|
| **NLP / Extraction** | `POST https://api.sarvam.ai/v2/chat/completions` | `sarvam-105b` | `messages`, `temperature: 0.1`, `reasoning_effort: null`, `stream: false` | Reasoning is ON by default — set `null` for fast JSON extraction. |
| **Speech-to-Text** | `POST https://api.sarvam.ai/speech-to-text` | `saaras:v4` | `multipart/form-data`: `file`, `model`, `mode: "codemix"`, optional `language_code`, `keyterms` | Max **30 seconds** per REST clip. Do **not** set `Content-Type` manually with `FormData`. |
| **Text-to-Speech** | `POST https://api.sarvam.ai/text-to-speech` | `bulbul:v4-flash` | `text` (≤2500 chars), `model`, `language_code`, `speaker`, `pace` | Omitting `model` defaults to an older version. Returns base64 WAV in `audios[0]`. |

---

## Appendix B: Troubleshooting Matrix

| Symptom | Likely Cause | Fix |
|---|---|---|
| `Cannot find module './config/env'` | ESM + `NodeNext` missing `.js` extension | Import as `'./config/env.js'` inside `.ts` files |
| `401 Unauthorized` from Sarvam | Missing/wrong `SARVAM_API_KEY` or wrong header name | Check `.env` loaded and header is `api-subscription-key` |
| `JSON.parse` crash after `sarvamChat` | Model wrapped JSON in ```` ```json ```` fences or added prose | Use `extractJsonObject()`, lower `temperature` to `0.1`, set `reasoning_effort: null` |
| CORS error in browser | Frontend origin doesn't match `CLIENT_URL` | Use Vite `/api` proxy in dev; set exact deployed URL in `CLIENT_URL` for prod |
| `multer` receives `undefined` file | Form field name mismatch | Ensure both `form.append("audio", ...)` and `upload.single("audio")` match |
| Sarvam STT error on audio file | Exceeded 30s or unsupported format | Auto-stop recorder at 28s; check `MediaRecorder.isTypeSupported` |
| Prisma `Decimal` prints weird object in JSON | `Decimal` serializes raw object | Format with `.toFixed(2)` when mapping DB records to API DTOs |
| Port `4000` already in use | Previous dev server still running | Change `PORT` in `.env` or stop the old process |

---

## Appendix C: Suggested Git Commit Progression

Commit at the end of every working phase so your history is clean and easy to revert:

1. `chore: add gitignore, env example, and typescript setup`
2. `feat(api): add zod env validation and sarvam 105b client`
3. `feat(api): implement structured expense extraction and schema validation`
4. `feat(api): add express rest api with in-memory expense workflow`
5. `feat(db): add postgresql prisma schema, migrations, and seed script`
6. `feat(api): implement deterministic analytics summary endpoints`
7. `feat(web): build react dashboard with confirmation flow and charts`
8. `feat(voice): integrate saaras v4 speech-to-text recording`
9. `feat(voice): integrate bulbul v4 flash spoken summaries`
10. `feat(budgets): add budgets, savings goals, and grounded ai insights`
11. `test: add unit tests and deployment configuration`
