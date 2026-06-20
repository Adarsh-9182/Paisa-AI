# Paisa — Your Personal AI CFO

A production-grade foundation for **Paisa**, an AI-powered financial operating system for students and young professionals in India. This is **not** a budgeting app — it is a personal CFO that understands your money, scores your financial health, and (in later phases) narrates personalised guidance on top of a deterministic finance engine.

> **Scope of this repository.** This is the **Phase 1 production foundation**: architecture, data model, authentication, onboarding, the deterministic finance engine, the dashboard, and the secure document-ingestion pipeline. It is engineered so the remaining product surface (transactions, AI CFO chat, insights, Stripe, observability) bolts on without rework. The exact build status — what's implemented and what's deliberately deferred — is in [Build status](#build-status) below. Nothing here is a placeholder or a mock; every file is real, typed, and wired.

---

## Table of contents

1. [Architecture overview](#1-architecture-overview)
2. [Folder structure](#2-folder-structure)
3. [Database design](#3-database-design)
4. [Prisma schema](#4-prisma-schema)
5. [Environment variables](#5-environment-variables)
6. [Install & run locally](#6-install--run-locally)
7. [Implementation order](#7-implementation-order)
8. [Deploy to GitHub + Vercel](#8-deploy-to-github--vercel)
9. [Security model](#9-security-model)
10. [Testing](#10-testing)
11. [Build status](#build-status)
12. [Production checklist & known risks](#11-production-checklist--known-risks)

---

## 1. Architecture overview

**Stack:** Next.js 15 (App Router) · TypeScript (strict) · Tailwind + shadcn/ui · PostgreSQL · Prisma · Auth.js (NextAuth v5) · Zod · Zustand · S3-compatible storage · Vercel.

**The single most important invariant:**

> **All financial computation lives in the deterministic finance engine (`src/features/dashboard/lib/finance-engine.ts`). UI components, route handlers, and the future LLM never compute money — the AI will only ever *narrate* the engine's structured output.**

This is what makes Paisa trustworthy and testable: every number on the dashboard is produced by one pure, unit-tested function, not by a model that can hallucinate.

**Layering (per feature):**

```
schema (Zod)  →  repository (Prisma only)  →  service (business logic)
     →  action / route handler (auth + validation + rate limit)  →  component (UI)
```

Each `src/features/*` slice owns its full vertical. Cross-cutting concerns (auth, db, storage, security, env) live in `src/lib`. This keeps blast radius small and lets the codebase scale to many features without a tangle of shared mutable state.

**Why these specific choices:**

- **Auth.js v5 + Credentials + JWT sessions.** Credentials provider forces a stateless JWT strategy, which scales cleanly on serverless. `Account`/`Session` tables are kept so OAuth can be added later with zero migration.
- **Split auth config.** `auth.config.ts` is edge-safe (no Prisma/bcrypt) for middleware; `auth/index.ts` runs in the Node runtime with the Prisma adapter and Credentials authorize. This avoids shipping bcrypt to the edge.
- **Onboarding gating in server layouts, not middleware.** The gate reads the DB fresh in `(app)/layout.tsx`, so a just-completed onboarding is reflected immediately instead of waiting for the JWT to refresh.
- **Money as `Decimal(14,2)`.** Stored exactly; converted to `number` only at the service boundary feeding the engine.
- **Direct-to-S3 uploads.** The browser uploads to object storage via a short-lived presigned URL; file bytes never transit the app server.

---

## 2. Folder structure

```
paisa/
├── prisma/
│   ├── schema.prisma            # full data model
│   └── seed.ts                  # demo user + financial profile + goals
├── src/
│   ├── app/
│   │   ├── (app)/               # authenticated area (onboarding-gated)
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── documents/page.tsx
│   │   │   └── layout.tsx        # auth + onboarding gate (DB-fresh)
│   │   ├── (auth)/               # login / signup / forgot / reset
│   │   │   ├── login/page.tsx
│   │   │   ├── signup/page.tsx
│   │   │   ├── forgot-password/page.tsx
│   │   │   ├── reset-password/page.tsx
│   │   │   └── layout.tsx        # redirects already-authed users
│   │   ├── api/
│   │   │   ├── auth/[...nextauth]/route.ts
│   │   │   ├── csrf/route.ts     # double-submit CSRF token issuance
│   │   │   ├── documents/upload/route.ts
│   │   │   ├── documents/confirm/route.ts
│   │   │   └── health/route.ts   # liveness + DB readiness
│   │   ├── onboarding/page.tsx
│   │   ├── layout.tsx            # root: fonts + Toaster
│   │   ├── page.tsx             # landing
│   │   └── globals.css
│   ├── components/
│   │   ├── layout/app-nav.tsx
│   │   └── ui/                   # shadcn primitives
│   ├── features/
│   │   ├── auth/                 # schemas · repositories · services · actions · components
│   │   ├── onboarding/           # + store (Zustand wizard) + steps
│   │   ├── dashboard/            # + lib/finance-engine.ts (+ tests)
│   │   └── documents/            # + presigned upload pipeline
│   ├── lib/
│   │   ├── auth/                 # auth.config.ts · index.ts · password.ts
│   │   ├── db/                   # Prisma singleton
│   │   ├── env/                  # Zod-validated env (fail-fast)
│   │   ├── security/             # rate-limit · csrf · headers
│   │   ├── storage/              # S3 presigning
│   │   └── utils/                # cn · formatINR · formatPercent
│   ├── types/                    # action.ts · next-auth.d.ts
│   └── middleware.ts             # auth gate + security headers/CSP
├── .env.example
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 3. Database design

The model is normalised around a single `User`, with one-to-one financial context and one-to-many goals/documents.

| Table | Purpose |
|---|---|
| `users` | Identity, credentials hash, onboarding completion timestamp |
| `accounts`, `sessions`, `verification_tokens` | Auth.js core (kept for future OAuth) |
| `password_reset_tokens` | Single-use, hashed-at-rest, 1-hour TTL reset tokens |
| `profiles` | Personal context: age, city, occupation (1:1) |
| `financial_profiles` | Income, expenses, loans, savings, risk profile (1:1) |
| `goals` | Per-user goals with target/current amounts (`@@unique([userId, type])`) |
| `documents` | Uploaded statements with storage key + lifecycle status |
| `document_processing_jobs` | Queue rows for future parse/classify (retry-aware) |

Money columns are `Decimal(14,2)`. Document status is a strict enum lifecycle: `PENDING_UPLOAD → UPLOADED → PROCESSING → PROCESSED | FAILED`.

---

## 4. Prisma schema

The complete schema is in [`prisma/schema.prisma`](./prisma/schema.prisma). Highlights:

- `User.passwordHash` is nullable so OAuth-only users slot in later.
- `User.onboardingCompletedAt` drives the onboarding gate.
- `PasswordResetToken.tokenHash` is unique; the raw token only ever exists in the emailed link.
- `Goal` has `@@unique([userId, type])` so a user can't create duplicate goals of the same type, and indexes on `userId`.
- `Document.storageKey` is unique; `@@index` on `userId` and `status` for list/queue queries.

After editing the schema, run `npm run db:generate` then `npm run db:migrate`.

---

## 5. Environment variables

Copy `.env.example` → `.env` and fill in. **Every server variable is validated by Zod at boot** (`src/lib/env/index.ts`) — a missing or malformed required value fails the build/start by design, so you never ship a half-configured deploy.

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | ✅ | Pooled Postgres connection (runtime) |
| `DIRECT_URL` | ⬜ | Unpooled connection for Prisma Migrate |
| `AUTH_SECRET` | ✅ | ≥32 chars. `openssl rand -base64 32` |
| `AUTH_URL` | ⬜ | Canonical app URL (set in prod) |
| `AUTH_TRUST_HOST` | ⬜ | `true` behind a proxy / on Vercel |
| `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | ✅ | Object storage |
| `S3_ENDPOINT`, `S3_FORCE_PATH_STYLE` | ⬜ | For R2 / MinIO / Wasabi |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | ⬜ | Durable rate limiting in prod |
| `ALLOWED_ORIGINS` | ⬜ | Comma-separated origins for Server Action CSRF |
| `NEXT_PUBLIC_APP_URL` | ✅ | Public base URL |

---

## 6. Install & run locally

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
#   → set DATABASE_URL, AUTH_SECRET (openssl rand -base64 32), S3_*, NEXT_PUBLIC_APP_URL

# 3. Generate the Prisma client and create the schema
npm run db:generate
npm run db:migrate        # creates tables via a dev migration

# 4. (Optional) seed a demo account
npm run db:seed           # demo@paisa.app / Password123

# 5. Start the dev server
npm run dev               # http://localhost:3000
```

A local Postgres in Docker works out of the box:

```bash
docker run --name paisa-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=paisa -p 5432:5432 -d postgres:16
```

For S3 locally, point `S3_ENDPOINT` at a MinIO container and set `S3_FORCE_PATH_STYLE=true`.

---

## 7. Implementation order

If you're reading the codebase or extending it, this is the dependency order things were built in — and the order to add new features:

1. **Foundation** — `lib/env`, `lib/db`, `lib/utils`, design tokens (`globals.css`, `tailwind.config.ts`).
2. **Security primitives** — `lib/security/{rate-limit,csrf,headers}`, `middleware.ts`.
3. **Auth** — Prisma auth tables → `lib/auth` (password, config, NextAuth) → `features/auth` (schemas → repositories → services → actions → forms) → `(auth)` pages.
4. **Onboarding** — Zod schemas → Zustand store → step components → wizard → `complete-onboarding` action → repository transaction → `/onboarding` page.
5. **Finance engine** — pure `computeFinanceSummary` + its unit tests. **Build this before any UI that shows numbers.**
6. **Dashboard** — service (Decimal→number→engine) → cards → `(app)/dashboard`.
7. **Documents** — schemas → repository (+ job) → service (presign/confirm) → route handlers (auth + CSRF + rate limit) → upload/list components → `(app)/documents`.
8. **Next phases** — transactions → insights → AI CFO chat → Stripe → observability (see roadmap).

---

## 8. Deploy to GitHub + Vercel

This repo is structured to deploy to Vercel with no extra adapter or Dockerfile.

**Push to GitHub:**

```bash
git init
git add .
git commit -m "Paisa: production foundation"
git branch -M main
git remote add origin git@github.com:<you>/paisa.git
git push -u origin main
```

**Provision infrastructure:**

- **Database** — a managed Postgres (Neon, Supabase, or RDS). Use the pooled URL for `DATABASE_URL` and the direct URL for `DIRECT_URL`.
- **Storage** — an S3 bucket or Cloudflare R2. Lock the bucket down to private; the app issues short-lived presigned URLs.
- **(Recommended) Upstash Redis** — for durable, cross-instance rate limiting.

**Deploy on Vercel:**

1. Import the GitHub repo in the Vercel dashboard.
2. Add every variable from `.env.example` under **Project → Settings → Environment Variables**. Set `AUTH_TRUST_HOST=true`, and set `AUTH_URL` / `NEXT_PUBLIC_APP_URL` / `ALLOWED_ORIGINS` to your production domain.
3. The build command is already `prisma generate && next build` (via `package.json`), so the Prisma client is generated on every deploy.
4. Run migrations against production once: `npx prisma migrate deploy` (locally with prod `DIRECT_URL`, or as a Vercel deploy/build hook).
5. Deploy. Verify `GET /api/health` returns `{ status: "ok", db: "up" }`.

A GitHub Actions workflow at `.github/workflows/ci.yml` runs lint, type-check, and the engine tests on every push/PR.

---

## 9. Security model

- **Passwords** — bcryptjs at cost 12 (pure-JS, serverless-safe). Login uses a timing-safe dummy verify on unknown emails to avoid user enumeration.
- **Password reset** — dedicated table; raw token sha256-hashed at rest, single-use, 1-hour TTL; neutral responses regardless of whether the email exists.
- **Rate limiting** — `RateLimiter` interface with an in-memory backend for dev and an Upstash branch for prod. Applied to login, signup, password reset, and upload requests.
- **CSRF** — Server Actions are protected by Next.js `allowedOrigins`; hand-rolled route handlers (uploads) use a double-submit-cookie token verified with `timingSafeEqual`.
- **Headers/CSP** — security headers and a Content-Security-Policy applied in middleware.
- **Validation** — every external input is parsed with Zod at the boundary; the server re-validates onboarding even though the client already did.
- **Authorization** — every action and route handler re-checks the session and scopes DB reads/writes to the owning `userId`.
- **Env** — validated at boot; secrets never imported into client components.

---

## 10. Testing

The deterministic finance engine is unit-tested with the Node test runner — no framework needed:

```bash
npm test
```

`src/features/dashboard/lib/finance-engine.test.ts` covers healthy/critical profiles, the zero-income edge case, determinism, and the band thresholds. Because all money math is centralised in one pure function, this small suite locks down the most important correctness surface in the product. As features land, mirror this pattern: pure logic in a `lib/` module, exhaustively tested, with thin services/handlers around it.

---

## Build status

**Implemented and wired (this repo):**

- Architecture, folder structure, and full Prisma data model
- Auth: signup, login, logout, JWT sessions, password reset (request + reset), protected routes, middleware
- Onboarding: 4-step wizard (personal → financial → goals → risk), atomic persistence, server gating
- Deterministic finance engine + unit tests
- Dashboard: health score, income/expense/surplus/savings-rate metrics, emergency-fund status, goal progress
- Documents: presigned direct-to-S3 upload, ownership-checked confirm, status lifecycle, list UI
- Security: rate limiting, CSRF, security headers/CSP, Zod-validated env
- Health check, seed script, CI workflow, Vercel-ready config

**Deliberately deferred to later phases** (the original product spec; the foundation is shaped to receive them without rework):

- Transaction CRUD engine and categorisation
- AI CFO chat + orchestration (LLM narrates engine output only)
- Insights engine (trends, warnings, monthly summaries)
- Stripe subscriptions (checkout, webhooks, billing portal)
- Document **parsing/extraction** (upload + the job queue schema exist; the worker does not)
- Sentry / PostHog / Docker / email transport (email service logs reset links in dev; wire Resend/SES for prod)

This separation is intentional: shipping a correct, secure spine first — with the money-math invariant enforced — is what lets the AI and monetisation layers be added safely on top.

---

## 11. Production checklist & known risks

**Before going live:**

- [ ] Run `prisma migrate deploy` against production; confirm `/api/health` is green.
- [ ] Set `AUTH_TRUST_HOST=true` and a strong `AUTH_SECRET`; set prod `ALLOWED_ORIGINS`.
- [ ] Wire the **Upstash** rate-limit backend (the in-memory limiter does **not** hold across serverless instances).
- [ ] Wire a real **email transport** (Resend/SES) in `features/auth/services/email.service.ts`.
- [ ] Lock the S3 bucket to private; confirm CORS allows `PUT` from your domain for presigned uploads.
- [ ] Tighten the CSP to use a nonce before adding third-party scripts.

**Known risks / deliberate trade-offs:**

- **Money as Decimal vs. integer paise.** Stored as `Decimal(14,2)` and converted to `number` for ratio math, which is safe at these magnitudes. If you later add high-volume transaction summation, consider storing **integer paise** end-to-end to eliminate any floating-point risk.
- **JWT staleness.** Onboarding state is read DB-fresh in the server layout to dodge stale-JWT redirects; if you add more session-derived gates, refresh the session token after the mutating action rather than relying on the JWT.
- **In-memory rate limiting in dev.** Correct for a single node only — must be swapped for Upstash in production (branch already stubbed).
- **Document worker not built.** Uploads and the job rows exist, but nothing processes them yet; documents will sit at `UPLOADED` until the parse worker ships.

---

_© Paisa. Educational financial guidance — not regulated financial advice._
