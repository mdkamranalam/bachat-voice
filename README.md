# Bachat Voice

**Your multilingual AI-powered personal finance assistant.**

Bachat Voice is an AI-powered, voice-first personal finance application designed to make expense tracking and personal budgeting more accessible through natural conversations.

Users can describe their expenses in everyday language, including Hindi, Hinglish and other supported Indian languages. The application uses Sarvam AI to understand expense descriptions, extract structured transaction information and provide conversational financial insights.

The goal is to make personal expense management simpler, more intuitive and accessible to users who prefer speaking over manually entering financial information.

> **Project status:** MVP implemented and deployed (Vercel + Render + Neon PostgreSQL) with all five Sarvam AI integrations (`sarvam-105b`, `saaras:v4`, `bulbul:v4-flash`, `mayura:v1`, and `Document AI`) verified live.

---

## Table of Contents

- [Overview](#overview)
- [Problem Statement](#problem-statement)
- [Project Goals](#project-goals)
- [Core Features](#core-features)
- [How It Works](#how-it-works)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Sarvam AI Integration](#sarvam-ai-integration)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Expense Extraction Example](#expense-extraction-example)
- [Data Integrity and Financial Safeguards](#data-integrity-and-financial-safeguards)
- [Development Roadmap](#development-roadmap)
- [Testing Strategy](#testing-strategy)
- [Security Considerations](#security-considerations)
- [Limitations](#limitations)
- [Official Documentation](#official-documentation)

---

## Overview

Managing everyday expenses is important, but manually recording transactions and maintaining budgets can become inconvenient.

Bachat Voice addresses this problem through a conversational interface that allows users to describe their expenses naturally.

For example:

**User:**

"Aaj maine 250 rupaye lunch pe aur 120 rupaye auto mein kharch kiye."

**Bachat Voice:**

The application processes the input and identifies two candidate transactions:

| Amount | Category | Description |
|---:|---|---|
| ₹250 | Food | Lunch |
| ₹120 | Transport | Auto |

The extracted information is presented to the user for confirmation before being saved.

Once confirmed, the transactions update the user's expense history and spending analytics.

Bachat Voice aims to combine multilingual AI capabilities with conventional backend engineering and deterministic financial calculations.

## Problem Statement

Traditional expense-tracking applications generally require users to manually enter transaction amounts, categories and descriptions.

This creates friction, particularly for users who:

- Prefer communicating in their native language.
- Frequently make small transactions.
- Find manual expense categorization inconvenient.
- Want to understand their spending without navigating complicated financial dashboards.
- Struggle to maintain consistent expense records.

Bachat Voice aims to reduce this friction through natural-language expense recording and conversational financial assistance.

## Project Goals

1. Enable natural-language expense recording.
2. Support voice-based expense input in supported Indian languages.
3. Automatically extract structured transaction information.
4. Provide user-controlled transaction confirmation.
5. Maintain reliable expense records.
6. Provide understandable spending analytics.
7. Help users establish budgets and savings goals.
8. Make personal finance management accessible through conversational AI.

## Core Features

The following features define the intended product scope.

### 1. Natural-Language Expense Recording

Users can enter expenses using ordinary conversational language instead of filling out traditional transaction forms.

Examples:

- "I spent 500 rupees on groceries."
- "Aaj 150 rupaye petrol pe kharch hue."
- "Yesterday I paid 1200 rupees for electricity."
- "Add 80 rupees for evening snacks."

Sarvam 105B will be used to interpret the input and extract structured transaction information.

**Status:** Implemented.

### 2. AI-Powered Expense Extraction

The application will identify relevant transaction attributes:

- Amount
- Currency
- Category
- Description
- Transaction date
- Additional contextual information, when available

For inputs containing multiple expenses, the application will extract each transaction separately.

**Status:** Implemented.

### 3. Transaction Confirmation

AI-generated transaction information will not automatically become a financial record.

Users will be able to review extracted transactions, correct inaccurate information and confirm transactions before persistence.

**Status:** Implemented.

### 4. Expense Management

Users will be able to:

- View recorded expenses.
- Browse transaction history.
- Filter expenses by category.
- Filter transactions by date.
- Correct transaction details.
- Delete transactions.

**Status:** Implemented.

### 5. Spending Analytics

The application will provide useful spending information through:

- Total expenditure.
- Daily and weekly spending.
- Monthly expenditure.
- Category-wise expense breakdown.
- Spending trends.

**Status:** Implemented.

### 6. Voice-Based Expense Recording

Users will be able to speak their expenses instead of typing them.

Saaras v4 will convert supported speech into text, which will then be processed by the expense extraction engine.

**Status:** Implemented.

### 7. Multilingual Conversational Experience

The application will be designed around supported Indian languages and code-mixed conversations.

Initial development will prioritize Hindi, Hinglish and English, with additional supported languages introduced based on testing.

**Status:** Implemented.

### 8. AI-Generated Voice Responses

Bulbul v4 Flash will generate spoken responses to make the application more conversational and accessible.

For example:

"Your total spending this week is ₹3,450. Food expenses account for ₹1,200."

**Status:** Implemented.

### 9. Budget and Savings Management

Users will eventually be able to:

- Set monthly budgets.
- Define category-wise spending limits.
- Create savings goals.
- Monitor remaining budgets.
- Receive spending notifications.
- Understand opportunities to reduce unnecessary expenditure.

**Status:** Implemented (monthly budget limit, savings goals with progress tracking, and grounded AI Q&A coach).

---

## How It Works

The intended primary workflow:

1. The user enters an expense description or records a voice message.
2. Saaras v4 converts speech into text when voice input is used.
3. Sarvam 105B interprets the text and extracts candidate transactions.
4. The backend validates the model-generated information.
5. The application presents the transactions for user confirmation.
6. Confirmed transactions are stored in PostgreSQL.
7. The application calculates spending totals and updates the dashboard.
8. Bulbul v4 Flash can generate spoken responses when requested.

### Example Workflow

**Text input:**

"I spent 250 on lunch and 120 on an auto ride today."

**Extracted transaction data:**

```json
{
  "transactions": [
    {
      "amount": "250.00",
      "currency": "INR",
      "category": "Food",
      "description": "Lunch"
    },
    {
      "amount": "120.00",
      "currency": "INR",
      "category": "Transport",
      "description": "Auto ride"
    }
  ]
}
```

This is an illustrative target output, not a claim about an already implemented API response.

---

## Technology Stack

The following technologies are selected for the planned application.

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React | User interface |
| Language | TypeScript | Type safety |
| Build Tool | Vite | Frontend development and bundling |
| Styling | Tailwind CSS | Responsive interface |
| Backend | Node.js | Server-side runtime |
| Backend Framework | Express.js | REST API development |
| Language | TypeScript | Backend type safety |
| AI | Sarvam 105B | Natural-language understanding and expense extraction |
| Speech Recognition | Saaras v4 | Speech-to-text |
| Speech Generation | Bulbul v4 Flash | Text-to-speech |
| Validation | Zod | Runtime schema validation |
| Database | PostgreSQL | Persistent transaction storage |
| ORM | Prisma | Database access and schema management |
| Version Control | Git and GitHub | Source control |

### Why This Stack?

- **TypeScript:** Provides static type checking across the frontend and backend.
- **React:** Supports component-based development and reusable UI elements.
- **Node.js and Express:** Provide a straightforward REST API layer for AI integrations and application logic.
- **PostgreSQL:** Offers reliable relational data storage.
- **Prisma:** Provides type-safe database access and schema migrations.
- **Zod:** Validates untrusted model-generated data before application processing.
- **Sarvam AI:** Provides Indian-language conversational and speech capabilities.

---

## System Architecture

Bachat Voice follows a frontend-backend architecture with external Sarvam AI integrations.

### High-Level Architecture

```mermaid
flowchart TD
    U["User"] --> FE["React + TypeScript Frontend"]

    FE --> API["Node.js + Express Backend"]

    API --> ASR["Saaras v4 Speech Recognition"]

    ASR --> NLP["Sarvam 105B"]

    NLP --> VAL["Zod Validation"]

    VAL --> CONF["Transaction Confirmation"]

    CONF --> DB[("PostgreSQL")]

    DB --> ENG["Financial Calculation Engine"]

    ENG --> DASH["Expense Analytics"]

    DASH --> FE

    API --> TTS["Bulbul v4 Flash"]

    TTS --> FE
```

### Architectural Responsibilities

**Frontend**

- Collect text and voice inputs.
- Display extracted transactions.
- Allow transaction corrections and confirmation.
- Display expense history and analytics.
- Present conversational responses.

**Backend**

- Expose REST APIs.
- Communicate with Sarvam AI.
- Validate incoming requests.
- Validate AI-generated transaction data.
- Apply financial business rules.
- Manage database operations.
- Handle errors and API authentication.

**AI Integration Layer**

- Process natural-language expense descriptions.
- Convert supported speech into text.
- Generate conversational responses.
- Return structured information to the backend.

**Database**

- Store confirmed transactions.
- Maintain expense categories.
- Store budget and savings information.
- Support transaction filtering and analytics.

---

## Sarvam AI Integration

Sarvam AI is the primary AI infrastructure provider for Bachat Voice.

Three products are planned for the initial voice-enabled experience.

### 1. Sarvam 105B — Language Understanding

**Model ID:** `sarvam-105b`

Used for:

- Understanding natural-language expense descriptions.
- Extracting multiple transactions.
- Identifying transaction categories.
- Interpreting supported Indian-language inputs.
- Generating conversational financial explanations.

**API endpoint:**

```http
POST https://api.sarvam.ai/v2/chat/completions
```

Authentication:

```http
api-subscription-key: YOUR_SARVAM_API_KEY
```

The backend will communicate with the Chat Completions V2 API.

Official documentation:

https://docs.sarvam.ai/api-reference/chat/chat-completions-v2

### 2. Saaras v4 — Speech Recognition

**Model ID:** `saaras:v4`

Used for:

- Converting spoken expenses into text.
- Supporting voice-based transaction recording.
- Processing supported Indian languages.
- Handling supported code-mixed speech.

For short voice inputs, the REST API will be used initially.

**API endpoint:**

```http
POST https://api.sarvam.ai/speech-to-text
```

The REST API accepts audio using multipart form data.

The short-clip REST endpoint supports audio up to 30 seconds per request. Longer recordings require a suitable batch or streaming workflow.

Official documentation:

https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api

### 3. Bulbul v4 Flash — Speech Generation

**Model ID:** `bulbul:v4-flash`

Used for:

- Generating spoken responses.
- Reading spending summaries.
- Providing conversational voice feedback.
- Supporting spoken financial explanations.

**API endpoint:**

```http
POST https://api.sarvam.ai/text-to-speech
```

The API returns audio in a JSON response containing base64-encoded audio data.

The application will explicitly configure the model, language code and compatible speaker.

Official documentation:

https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/rest-api

### 4. Mayura — Multilingual Translation

**Model ID:** `mayura:v1`

Used for:

- Translating verified spending summaries and AI coach replies into 11 Indian languages (`en-IN`, `hi-IN`, `bn-IN`, `ta-IN`, `te-IN`, `mr-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `pa-IN`, `od-IN`).
- Using `mode: "code-mixed"` for natural conversational output (e.g., Tanglish, Banglish, Hinglish) before passing to Bulbul v4 Flash.

**API endpoint:**

```http
POST https://api.sarvam.ai/translate
```

### 5. Document AI — Receipt & Bill Scanning

**Model:** Sarvam Vision

Used for:

- Parsing uploaded photos and PDFs of grocery receipts, restaurant bills, and utility bills (`.jpg`, `.png`, `.pdf`).
- Running the async Document AI job lifecycle (`submit → poll status → fetch results`) and feeding parsed text straight into `sarvam-105b` + Zod + Review & Confirm.

**API endpoints:**

```http
POST https://api.sarvam.ai/doc-ai/v1/job/parse
GET  https://api.sarvam.ai/doc-ai/v1/job/{job_id}/status
GET  https://api.sarvam.ai/doc-ai/v1/job/{job_id}/results
```

### API Security

All Sarvam API integrations will be performed through the backend.

The API subscription key must never be exposed through frontend environment variables, client-side JavaScript or public source control.

---

## Repository Structure

The intended monorepo structure:

```text
bachat-voice/
│
├── apps/
│   │
│   ├── api/
│   │   ├── src/
│   │   │   ├── config/
│   │   │   │   └── env.ts
│   │   │   │
│   │   │   ├── lib/
│   │   │   │   └── sarvam.ts
│   │   │   │
│   │   │   ├── features/
│   │   │   │   └── expenses/
│   │   │   │       ├── expense.routes.ts
│   │   │   │       ├── expense.controller.ts
│   │   │   │       ├── expense.service.ts
│   │   │   │       └── expense.schema.ts
│   │   │   │
│   │   │   ├── app.ts
│   │   │   └── server.ts
│   │   │
│   │   ├── scripts/
│   │   ├── .env.example
│   │   └── package.json
│   │
│   └── web/
│       ├── src/
│       │   ├── components/
│       │   ├── features/
│       │   │   └── expenses/
│       │   │       ├── api/
│       │   │       ├── components/
│       │   │       └── types/
│       │   ├── pages/
│       │   ├── hooks/
│       │   ├── lib/
│       │   ├── App.tsx
│       │   └── main.tsx
│       │
│       └── package.json
│
├── docs/
│   ├── MVP.md
│   └── architecture.md
│
├── .gitignore
└── README.md
```

This is the target structure. Additional directories and files will be introduced as implementation progresses.

---

## Getting Started

### Prerequisites

Install the following development tools:

- Node.js 18 or later.
- npm.
- Git.
- A GitHub account.
- A Sarvam AI account with an active API key.

PostgreSQL will be required when database persistence is introduced.

### 1. Clone the Repository

```bash
git clone https://github.com/<YOUR_GITHUB_USERNAME>/bachat-voice.git

cd bachat-voice
```

Replace `<YOUR_GITHUB_USERNAME>` with your actual GitHub username.

### 2. Initialize the Backend

```bash
cd apps/api

npm install
```

### 3. Configure Environment Variables

Create a local `.env` file using the example configuration:

```bash
cp .env.example .env
```

Add your Sarvam API key:

```env
SARVAM_API_KEY=your_actual_sarvam_api_key
```

Keep this file private and never commit it.

### 4. Test the Sarvam Integration

Once the initial Sarvam test script has been implemented:

```bash
npm run test:sarvam
```

This command is intended to verify connectivity with the Sarvam Chat Completions V2 API.

### 5. Start Development

Frontend and backend development commands will be documented here as their respective application scripts are implemented.

**Note:** The repository is currently in early development. The commands above describe the initial backend setup and the planned test workflow; they do not imply that all application components are already available.

---

## Environment Configuration

The backend will use environment variables for external service credentials and application configuration.

### Current Configuration

| Variable | Description | Required |
|---|---|---|
| `SARVAM_API_KEY` | Sarvam AI API subscription key | Yes |

### Planned Configuration

Additional environment variables will be introduced when the corresponding components are implemented:

| Variable | Description |
|---|---|
| `PORT` | Backend server port |
| `DATABASE_URL` | PostgreSQL connection string |
| `CLIENT_URL` | Frontend origin for API configuration |

Never commit actual credentials or secrets.

---

## Expense Extraction Example

The following example illustrates the intended input and output contract of the expense extraction feature.

### Input

```text
I spent 500 rupees on groceries and 200 rupees on transportation today.
```

### Expected Structured Output

```json
{
  "transactions": [
    {
      "amount": "500.00",
      "currency": "INR",
      "category": "Groceries",
      "description": "Groceries"
    },
    {
      "amount": "200.00",
      "currency": "INR",
      "category": "Transport",
      "description": "Transportation"
    }
  ]
}
```

### Processing Flow

1. Receive the user's input.
2. Send the input to Sarvam 105B with an explicit extraction instruction.
3. Parse the model response.
4. Validate the resulting structure using Zod.
5. Reject invalid or incomplete transaction data.
6. Display valid candidate transactions for confirmation.
7. Persist only confirmed transactions.

The example is illustrative. Actual output will depend on the extraction schema, input context and validation rules implemented by the application.

---

## Data Integrity and Financial Safeguards

Financial data requires stricter handling than ordinary conversational text.

Bachat Voice will follow these principles:

### 1. Deterministic Financial Calculations

The LLM will interpret transaction descriptions but will not calculate authoritative account balances, expenditure totals or remaining budgets.

These calculations will be performed by backend application logic.

### 2. Structured Validation

All AI-generated transaction data will be treated as untrusted input.

The application will validate:

- Transaction amount.
- Currency.
- Category.
- Description.
- Date and time information.
- Required fields.
- Data types and permitted values.

### 3. User Confirmation

No extracted transaction will be considered a confirmed financial record until the user approves it.

### 4. Monetary Precision

Financial amounts will use appropriate decimal representations in the database rather than relying on binary floating-point arithmetic for currency calculations.

### 5. Transaction Integrity

The backend will be responsible for maintaining transaction consistency, preventing unintended duplicate records and enforcing business rules.

---

## Development Roadmap

Development will follow an incremental approach.

| Phase | Deliverable | Status |
|---|---|---|
| 1 | Repository initialization and environment setup | Completed |
| 2 | Sarvam 105B API integration | Completed |
| 3 | Structured expense extraction | Completed |
| 4 | Zod validation and backend REST API | Completed |
| 5 | PostgreSQL integration (Neon + Prisma) | Completed |
| 6 | React frontend and expense dashboard | Completed |
| 7 | Saaras v4 speech recognition | Completed |
| 8 | Bulbul v4 Flash speech generation | Completed |
| 9 | Budget management, savings goals & grounded AI coach | Completed |
| 10 | Cloud deployment (Vercel + Render) and documentation | Completed |
| 11 | Mayura (`mayura:v1`) multilingual translation (11 Indian languages) | Completed |
| 12 | Document AI receipt & bill scanning (JPG, PNG, PDF) | Completed |

The roadmap may be adjusted based on development progress and hackathon priorities.

---

## Testing Strategy

The application will be tested at multiple levels.

### API Testing

- Valid Sarvam API requests.
- Authentication failures.
- Invalid request parameters.
- API timeouts.
- Rate limits and service errors.

### Expense Extraction Testing

- Single expense descriptions.
- Multiple expenses in one sentence.
- Hindi and Hinglish inputs.
- Missing transaction amounts.
- Ambiguous descriptions.
- Invalid model-generated responses.

### Financial Logic Testing

- Correct expense totals.
- Category-wise aggregation.
- Date-based filtering.
- Budget calculations.
- Decimal precision.
- Duplicate transaction prevention.

### Integration Testing

- Frontend-to-backend communication.
- Backend-to-Sarvam communication.
- Database persistence.
- Transaction confirmation workflow.

Testing status and coverage will be updated as the implementation develops.

---

## Security Considerations

- API credentials must remain on the backend.
- Secrets must be stored in environment variables or an appropriate secrets manager.
- Environment files must be excluded from Git.
- User-provided input must be validated.
- AI-generated output must never be trusted without validation.
- Database operations must use safe query mechanisms.
- Application errors must not expose sensitive credentials.
- User financial information should only be accessible to its authorized owner.

Authentication and authorization will be introduced as part of the account-management implementation.

---

## Limitations

Bachat Voice is an expense-management and budgeting application.

The initial MVP will:

- Focus on user-entered expense information.
- Depend on Sarvam AI for supported natural-language and speech processing.
- Require user confirmation before transaction persistence.
- Use deterministic backend calculations for financial summaries.

The initial version will not:

- Connect directly to bank accounts.
- Initiate financial transactions.
- Provide lending or credit decisions.
- Provide investment recommendations.
- Guarantee the correctness of AI-extracted information without user verification.

The application is not a banking service or a substitute for professional financial advice.

---

## Official Documentation

### Sarvam AI

- [Sarvam AI Developer Documentation](https://docs.sarvam.ai/)
- [Chat Completions V2](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2)
- [Sarvam 105B](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b)
- [Saaras Speech-to-Text](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/overview)
- [Speech-to-Text REST API](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api)
- [Bulbul Text-to-Speech](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul)
- [Text-to-Speech REST API](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/rest-api)
- [Authentication](https://docs.sarvam.ai/api-reference/authentication)

### Development Technologies

- [React](https://react.dev/)
- [TypeScript](https://www.typescriptlang.org/docs/)
- [Vite](https://vite.dev/guide/)
- [Node.js](https://nodejs.org/docs/latest/api/)
- [Express.js](https://expressjs.com/)
- [PostgreSQL](https://www.postgresql.org/docs/)
- [Prisma](https://www.prisma.io/docs/)
- [Zod](https://zod.dev/)

---

## About the Project

**Bachat Voice** is being developed as a multilingual AI-powered personal finance assistant using Sarvam AI.

The project explores how Indian-language speech and language models can make everyday financial management more accessible through conversational interfaces.

Built for the **Sarvam AI Year-End Hackathon 2026**.

**Track:** Save More Money

---

*Bachat Voice — Speak your expenses. Understand your spending. Save smarter.*