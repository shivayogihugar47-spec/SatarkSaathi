# Satark Saathi — Digital Safety for India

Satark Saathi is an AI-assisted scam detection, explanation, and prevention web application built for Indian users. *Pehle satark, phir surakshit.* Scan suspicious SMS/WhatsApp text, links, or screenshots; uncover typosquatted bank domains and community-reported UPI/phone identifiers; and, if you have already paid, run a **Golden Hour** response with 1930 scripts, bank dispute messages, a cybercrime.gov.in complaint, and a printable evidence pack.

> Satark Saathi is an independent project and is not affiliated with or endorsed by the Government of India or any government agency. For official help call 1930 or visit cybercrime.gov.in.

Built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Neon Postgres + Drizzle ORM**, **Better Auth**, and **OpenRouter**.

---

## Features

### Detection — Multilingual AI Scam Scanner (`/scan`)

- **Inputs**: pasted SMS/WhatsApp text, URLs, or up to **3 payment/scam screenshots** (max 4 MB each, sent to the vision model as base64 and **never stored**).
- **Languages**: UI labels and AI explanations switch between **English**, **हिन्दी (Hindi)**, and **ಕನ್ನಡ (Kannada)**, persisted in `user_settings`.
- **Layer 1 — Deterministic rule engine** (`src/lib/scam/rule-engine.ts`): Levenshtein lookalike & homoglyph detection against Indian brands (`sbi`, `hdfc`, `icici`, `axis`, `paytm`, `phonepe`, `gpay`, `npci`, `irctc`, `amazon`, `flipkart`, `indiapost`, …), URL shorteners, suspicious TLDs, punycode (`xn--`), IP hosts, `@` userinfo tricks, excessive subdomains, and urgency/coercion keywords.
- **Layer 2 — Identifier extraction & shared warning list** (`src/lib/scam/identifiers.ts`): regex extracts UPI IDs, phone numbers, domains, and account numbers, then checks `reported_identifiers` for how many times the community has flagged each one.
- **Layer 3 — OpenRouter structured LLM** (`src/lib/scam/openrouter.ts`): enforces `response_format: json_schema` + Zod validation with prompt-injection delimiter hardening, false-positive calibration on genuine bank OTP/delivery alerts, one automatic retry, and deterministic fallback to rule-engine results if the LLM fails.
- **Result experience**: verdict badge, animated risk gauge, highlighted red-flag quotes, tactic chips, side-by-side AI vs rule-engine findings, action checklist, copyable safe reply, and official India reporting links (Chakshu, `cybercrime.gov.in`, `1930`).

### Golden Hour — Rapid Response (`/cases`)

For victims who already lost money or shared an OTP.

1. **`/cases/new`**: asks when the payment happened (default "just now") and accepts up to 3 payment screenshots **or** pasted SMS/bank-alert text. The vision model extracts, as strict Zod-validated JSON: UTR/transaction ID, amount, date-time, receiver name, receiver UPI ID or account, the user's bank, and the payment method. **Every field is editable before confirming — extraction is never trusted blindly.**
2. **Case page** (`/cases/[id]`): a prominent live **elapsed-time indicator** ("the sooner you report, the better the chance of freezing funds" — no recovery is promised) plus a step-by-step checklist persisted in `case_steps`:
   - a) Call **1930**, with a generated script containing your exact details to read out
   - b) Message to the **bank** asking to block/hold and dispute the transaction (copy button + **email** and **WhatsApp** share)
   - c) **Block the card/UPI handle** and change PINs and passwords
   - d) File on **cybercrime.gov.in**, with generated text for each field (incident description, date, amount, UTR, suspect identifiers)
   - e) Preserve evidence
   - f) Optional: report the number or link on **Chakshu** (Sanchar Saathi)

   All generated text is produced in the user's selected language **with an English copy for official forms**.
3. **Evidence pack** (`/cases/[id]/evidence`): a print-optimised HTML page (print CSS + a "Save as PDF" button via `window.print()` — no PDF library) showing the scam content, extracted transaction details, a timeline, identifiers, and the complaint text, with a disclaimer that it is **not a legal document**.
4. On case creation, the receiver UPI/account and any scam phone numbers and domains are added to `reported_identifiers` (incrementing `report_count`).

### Dashboard (`/dashboard`)

Stat cards (total scans, scams caught, cases open), a recent-scans list, open cases with progress bars, and a **"Most reported identifiers this week"** widget sourced from `reported_identifiers`.

### Learn (`/learn`)

- A library of the **8 most common Indian scams** (digital arrest, UPI refund/collect request, KYC update, fake courier/customs, job/task scam, electricity bill disconnection, loan app harassment, investment/crypto/stock tips) — each with **how it works**, **tell-tale signs**, **what to do**, and a **"Scan a similar message"** button that prefills the scanner.
- **Spot the Scam**: the LLM generates a short realistic message (scam or legitimate, random, in the chosen language); the user picks **Scam** or **Legit**; the explanation is revealed, and a **streak and score** are kept in `user_scores`.

### Polish

- **Settings** (`/settings`): language, and **delete my data** (removes the user's scans, cases, and account).
- **Privacy note** on the landing page: screenshots are processed in memory and never stored.
- Responsive on phones, accessible contrasts and labels, **error boundaries**, **toast notifications**, and a **`/api/health`** route.
- **5 Vitest unit tests** covering the URL rule engine and identifier regexes.

---

## Setup & Local Development

1. **Install dependencies**:
   ```bash
   pnpm install
   ```

2. **Configure environment variables**:
   ```bash
   cp .env.example .env.local
   ```

3. **Generate and apply Drizzle migrations**:
   ```bash
   pnpm db:generate
   pnpm db:migrate
   ```
   *(Or for quick prototyping directly against Neon: `pnpm db:push`)*

4. **Run tests and the dev server**:
   ```bash
   pnpm test
   pnpm dev
   ```

### Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Neon Postgres connection string (`sslmode=require`). |
| `BETTER_AUTH_SECRET` | Yes | Random 32+ character secret (`openssl rand -base64 32`). |
| `BETTER_AUTH_URL` | Yes | `http://localhost:3000` locally, or your Vercel URL in production. |
| `OPENROUTER_API_KEY` | Yes | OpenRouter API key. |
| `OPENROUTER_MODEL` | No | Vision + JSON-schema capable model. Defaults to `google/gemini-2.5-flash`. |

Authentication is email + password via **Better Auth** (accounts and sessions stored in your Neon Postgres database); no third-party OAuth is required.

---

## Architecture

```mermaid
flowchart TD
  subgraph Client["Browser (React 19 + Tailwind)"]
    UI["Pages: /scan · /cases · /dashboard · /learn · /settings"]
    Wiz["Scan / Case / Learn workspaces<br/>(client components + toasts)"]
  end

  subgraph Edge["Next.js Middleware"]
    MW["Auth route protection<br/>(/dashboard, /scan, /cases, /learn, /settings)"]
  end

  subgraph Server["Next.js Route Handlers (App Router)"]
    API_SCAN["/api/scan[/id]"]
    API_CASES["/api/cases · /api/cases/extract<br/>/api/cases/[id] · /steps"]
    API_LEARN["/api/learn/quiz · /quiz/answer"]
    API_MISC["/api/identifiers/report · /api/settings<br/>/api/account/delete · /api/health"]
  end

  subgraph Services["Domain Services (src/lib)"]
    RULE["Layer 1: Rule engine<br/>rule-engine.ts"]
    IDS["Layer 2: Identifier extraction<br/>identifiers.ts"]
    LLM["Layer 3: OpenRouter client<br/>openrouter.ts (json_schema + Zod)"]
    CASES["Golden Hour service + templates<br/>cases/service.ts · templates.ts"]
    EXTRACT["Vision payment extraction<br/>cases/extract.ts"]
    LEARN["Scam library + Spot the Scam<br/>learn/scam-library.ts"]
    RL["Rate limiting · i18n · auth-helpers"]
  end

  subgraph Data["Data & Providers"]
    DB[("Neon Postgres<br/>Drizzle ORM")]
    AUTH["Better Auth<br/>(DB sessions, scrypt email + password)"]
    OR["OpenRouter API<br/>(Gemini 2.5 Flash vision)"]
  end

  UI --> MW --> Server
  Wiz --> Server
  API_SCAN --> RULE & IDS & LLM
  API_CASES --> CASES & EXTRACT
  API_LEARN --> LEARN & LLM
  API_MISC --> RL
  RULE --> IDS
  IDS --> DB
  LLM --> OR
  EXTRACT --> OR
  CASES --> DB
  CASES --> IDS
  EXTRACT --> IDS
  LEARN --> LLM
  AUTH --> DB
  Services --> DB
```

**Data model (Drizzle, `src/db/schema.ts`)**: `user`, `session`, `account`, `verification` (Better Auth) plus domain tables `scans`, `reported_identifiers`, `cases`, `case_steps`, `user_settings`, `user_scores`, and `llm_rate_limits`.

---

## Demo Script (3 steps)

1. **Scan a KYC scam** → Sign in, go to `/scan`, paste an SMS like *"Dear customer, your SBI YONO KYC will expire today. Update immediately at https://sbi-kyc-update.xyz/login or your account will be blocked."* → expect a **Scam** verdict with a lookalike-domain rule finding, highlighted urgency quotes, and next steps.
2. **Scan a legit message that comes out Safe** → In `/scan`, paste a genuine alert like *"HDFC Bank: 482910 is your OTP for a transaction of INR 1,249.00 at Amazon India. Do NOT share this OTP with anyone."* → expect a **Safe** verdict with a reassuring explanation and no red flags.
3. **Start Golden Hour and download the evidence pack** → From the scam result, click **Start Golden Hour** (`/cases/new`), upload a payment screenshot or paste the bank alert, confirm the extracted UTR/amount/receiver fields, open the case to follow the 1930/bank/cybercrime checklist, then open **Evidence Pack** (`/cases/[id]/evidence`) and click **Save as PDF**.

Run the automated checks behind these flows with:

```bash
pnpm test        # rule-engine + identifier regex unit tests
pnpm build       # production build (no TypeScript errors)
```

---

## Deploying to Vercel

1. Push the repository to GitHub and import it into Vercel.
2. Add the environment variables from the table above in **Vercel → Project Settings**, setting `BETTER_AUTH_URL` to `https://your-app.vercel.app`.
3. Ensure Drizzle migrations are applied to your production Neon Postgres database (`pnpm db:migrate`) before the first request.
4. Deploy — the app is a standard Next.js App Router project with all data routes rendered on demand.
