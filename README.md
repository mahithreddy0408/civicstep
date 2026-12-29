<div align="center">
  <img src="frontend/public/civicstep-logo.png" alt="CivicStep logo" width="84" />
  <h1>CivicStep</h1>
  <p><strong>Clear steps to Indian public services — in 11 Indian languages.</strong></p>
  <p>
    A multilingual civic guidance web application built for the Sarvam AI Hackathon to help citizens understand public services, build document checklists, check documents locally before uploading, ask voice/text questions, and track submitted applications.
  </p>

  <p>
    <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=111" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=fff" alt="TypeScript 5.7" />
    <img src="https://img.shields.io/badge/Vite-6.2-646CFF?logo=vite&logoColor=fff" alt="Vite 6.2" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4.0-06B6D4?logo=tailwindcss&logoColor=fff" alt="Tailwind CSS 4.0" />
    <img src="https://img.shields.io/badge/Express-5.3-000000?logo=express&logoColor=fff" alt="Express 5.3" />
    <img src="https://img.shields.io/badge/Supabase-PostgreSQL_%26_Auth-3ECF8E?logo=supabase&logoColor=111" alt="Supabase" />
    <img src="https://img.shields.io/badge/Sarvam_AI-SDK_1.1.25-1A365D" alt="Sarvam AI" />
  </p>

  <p>
    <a href="https://civicstep-v1.vercel.app">Live Frontend</a> ·
    <a href="https://civicstep-xi.vercel.app/api/health">Backend Health</a> ·
    <a href="https://civicstep-prototype.vercel.app">UI Prototype</a> ·
    <a href="https://github.com/mahithreddy0408/civicstep">GitHub Repository</a>
  </p>
</div>

> **Disclaimer:** CivicStep is a hackathon MVP — **not** an official government portal and **not** affiliated with or endorsed by any government agency. Always verify fees, timelines, eligibility criteria, and final submissions on the relevant official `.gov.in` / `.nic.in` portal.

---

## Links & Demo Status

| Resource | URL | Notes |
| --- | --- | --- |
| **Frontend App** | https://civicstep-v1.vercel.app | React + Vite SPA hosted on Vercel (ensure production domain points to latest `main` build). |
| **Backend API** | https://civicstep-xi.vercel.app | Express 5 serverless API (`index.js` → `backend/server.js`). |
| **Backend Health** | https://civicstep-xi.vercel.app/api/health | Public readiness probe (`200 OK`). |
| **UI Prototype** | https://civicstep-prototype.vercel.app | Read-only design reference (`prototype/`). |
| **Repository** | https://github.com/mahithreddy0408/civicstep | Primary integration branch: `main`. |

---

## Problem Statement

Applying for basic Indian public services and welfare schemes is often frustrating for everyday citizens:

- Requirements, fees, and portal links are scattered across separate central and state websites.
- Forms rely on dense legal and bureaucratic terms (such as IFSC, EWS, or VID).
- Most portals prioritize English over regional Indian languages.
- Minor document mistakes (blurry scans, wrong file size, missing proof) lead to avoidable rejections and repeated office visits.

## Our Solution

CivicStep brings preparation, plain-language guidance, and post-submission tracking into a single accessible web app:

1. **Ask naturally** in text or voice across 11 Indian languages using Sarvam AI (with deterministic mock mode for local development).
2. **Prepare once** using 17 built-in document checklist templates, Sarvam AI–generated starter checklists, DigiLocker guidance, and expiry reminders.
3. **Check locally** with zero-upload browser-based document clarity checks (`DocScan`).
4. **Track securely** with real Supabase Auth and Row-Level-Security (RLS)–enforced application CRUD (`/api/applications`).

---

## Key Features

| Feature | Route | Storage / Backend | Description |
| --- | --- | --- | --- |
| **Home Co-Pilot & Voice** | `/` | Express + Sarvam AI | Multilingual chat, voice recording/transcription, TTS playback, UI translation, and personal readiness summary. |
| **Document Checklists & My Documents** | `/checklist` | `localStorage` (checklists) + Backend (apps) | Always-first `My Documents` section, 17 searchable default templates, Sarvam AI checklist generator (`POST /api/checklists/generate`), WhatsApp/SMS/copy share pack, print view, and embedded `My Applications & Status`. |
| **Application Status Tracker** | `/tracker` | **Supabase PostgreSQL** via `/api/applications` | Redirects to `/checklist?tab=my-documents`; `TrackerPage.tsx` and `ChecklistPage.tsx` support authenticated `GET`/`POST`/`PATCH`/`DELETE` for `income-cert` and `aadhaar` across stages `submitted`, `verification`, `approval`, and `ready`. |
| **Public Services Directory** | `/services` | Static catalog (`frontend/src/data/`) | Searchable service guidance with typical fees, timelines, listen support, and official portal links. |
| **Form Helper** | `/form-helper` | Static guide | Plain-language explanations and common mistakes for confusing form fields and acronyms. |
| **Local-Only DocScan** | `/docscan` | **On-device browser only** | Checks document blur, resolution, and file size client-side with **zero file uploads**. |
| **DigiLocker Guide** | `/digilocker` | `localStorage` | Separates Instant Digital, Hybrid, and Office Visit Required documents with a readiness tracker. |
| **Expiry & Renewals** | `/renewals` | `localStorage` | Tracks document expiry dates with due-soon counters, presets, family assignment, and quick renewal links. |
| **Family Profiles** | `/family` | `localStorage` | Household member profiles with tailored recommendations and linked checklist/renewal counts. |
| **Find a Center** | `/offices` | Static directory + Maps links | Locates Aadhaar Seva Kendra, PSK, RTO, CSC/MeeSeva, Tehsildar, and Municipal offices with directions links. |
| **Insights** | `/insights` | Local summary | Lightweight usage overview metrics (hidden in Simple Mode). |
| **Authentication** | `/login`, `/signup`, `/forgot-password` | **Supabase Auth REST** | Direct `/auth/v1/*` signup, login, refresh, logout, and password recovery with `window.location.origin` `?redirect_to=` handling and URL hash token cleanup. |
| **Command Palette** | Global (`Ctrl+K` / `Cmd+K`) | Client-side | Keyboard-first quick jump across pages, checklists, and offices. |

> **Storage distinction:** Only user authentication and tracked application records (`public.applications`) persist to Supabase. Checklists (`civicstep_saved_checklists_v1`), DigiLocker progress, renewals, family profiles, and DocScan checks run locally in the browser with no document uploads.

---

## Supported Languages

Verified from [`frontend/src/data/locales.ts`](frontend/src/data/locales.ts) — all **11** Sarvam AI supported Indian languages:

| Code | Language | Native Name | Script | Short Label |
| --- | --- | --- | --- | --- |
| `en-IN` | English (India) | English | Latin | EN |
| `hi-IN` | Hindi | हिन्दी | Devanagari | हिं |
| `bn-IN` | Bengali | বাংলা | Bengali | বাং |
| `gu-IN` | Gujarati | ગુજરાતી | Gujarati | ગુજ |
| `kn-IN` | Kannada | ಕನ್ನಡ | Kannada | ಕನ್ನ |
| `ml-IN` | Malayalam | മലയാളം | Malayalam | മല |
| `mr-IN` | Marathi | मराठी | Devanagari | मरा |
| `od-IN` | Odia *(speech code: `or-IN`)* | ଓଡ଼ିଆ | Odia | ଓଡ଼ି |
| `pa-IN` | Punjabi | ਪੰਜਾਬੀ | Gurmukhi | ਪੰਜ |
| `ta-IN` | Tamil | தமிழ் | Tamil | தமி |
| `te-IN` | Telugu | తెలుగు | Telugu | తెలు |

---

## Screenshots

No application screenshots are currently committed in this repository. Only the brand asset ([`frontend/public/civicstep-logo.png`](frontend/public/civicstep-logo.png)) is bundled.

---

## Technology Stack

| Layer | Technologies (verified from `package.json`) |
| --- | --- |
| **Frontend** | React `^19.0.0`, TypeScript `^5.7.3`, Vite `^6.2.0`, Tailwind CSS `^4.0.9`, React Router `^7.2.0`, Framer Motion `^12.4.0`, Lucide Icons `^0.475.0` |
| **Backend** | Node.js (CommonJS, built-in `fetch` & `node:test`), Express `^5.3.0`, Multer `^2.5.0`, `@ffprobe-installer/ffprobe@2.1.2` |
| **AI & Speech** | Sarvam AI SDK (`sarvamai@^1.1.25`) — `sarvam-105b-conversations` (chat & checklists), `saaras:v4` (STT), `bulbul:v4-flash` (TTS, speaker `simran_en_customer`), translation API |
| **Database & Auth** | Supabase PostgreSQL (4 SQL migrations, 13 tables, 31 RLS policies, 16 indexes, 10 triggers) & Supabase Auth REST (`/auth/v1/*`) |
| **Hosting** | Vercel (two separate projects: Vite frontend in `frontend/` and serverless Express API via root `index.js`) |

---

## System Architecture

```mermaid
flowchart TB
    Citizen["Citizen Browser (React 19 + Vite SPA)"]
    LocalData["Browser Local Storage (Checklists, Family, Renewals, DigiLocker)"]
    DocScan["Client-Side DocScan (Zero Uploads)"]
    SupaAuth["Supabase Auth (/auth/v1/*)"]
    ExpressAPI["Express 5 Serverless API (index.js -> backend/server.js)"]
    Sarvam["Sarvam AI SDK (Chat, Checklists, STT, TTS, Translate)"]
    FFprobe["FFprobe Audio Validator (max 30s, 4 MB)"]
    Elig["Eligibility Evaluator (backend/eligibility.js)"]
    PostgREST["Supabase PostgREST (/rest/v1/applications + RLS)"]
    Postgres["PostgreSQL (13 Tables, 31 RLS Policies)"]

    Citizen --> LocalData
    Citizen --> DocScan
    Citizen -->|"Signup / Login / Refresh"| SupaAuth
    Citizen -->|"CORS + Bearer JWT"| ExpressAPI

    ExpressAPI -->|"Verified via GET /auth/v1/user"| SupaAuth
    ExpressAPI -->|"Forwarded Caller JWT + Anon Key"| PostgREST
    PostgREST --> Postgres

    ExpressAPI --> FFprobe
    FFprobe --> Sarvam
    ExpressAPI --> Sarvam
    ExpressAPI --> Elig
```

---

## Project Folder Structure

```text
civicstep/
├── index.js                      # Root Express entrypoint discovered by Vercel
├── vercel.json                   # Bundles @ffprobe-installer/linux-x64/** into index.js
├── package.json                  # Backend scripts and dependencies
├── .env.example                  # Backend & Supabase env var template (no secrets)
├── THIRD_PARTY_NOTICES.md        # FFprobe wrapper/binary license notices
├── backend/
│   ├── server.js                 # Express 5 routes, CORS, Multer, rate limiter, errors
│   ├── supabase.js               # Zero-dep PostgREST/Auth fetch client & validators
│   ├── auth.js                   # Backend auth helper module
│   ├── check-supabase.js         # Supabase connectivity check script
│   ├── eligibility.js            # Pure 3-question demo eligibility evaluator
│   ├── audio-duration.js         # FFprobe wrapper with timeouts & stream validation
│   ├── scripts/                  # Seed validator & idempotent PostgREST seed CLI
│   └── tests/                    # 7 node:test suites (applications, audio, eligibility, index, sarvam, seed, server)
├── sarvam-ai/
│   ├── sarvam.mjs                # Sarvam AI SDK integration & deterministic mock mode
│   ├── conversation.mjs          # Conversation & checklist generation helpers
│   └── test.mjs                  # Standalone Sarvam smoke check
├── frontend/
│   ├── package.json              # Frontend scripts and dependencies
│   ├── vercel.json               # SPA rewrite rules
│   ├── .env.example              # Frontend env var template
│   ├── public/civicstep-logo.png # Brand logo
│   └── src/
│       ├── pages/                # 13 route pages (Home, Checklist, Tracker, DocScan, Services, etc.)
│       ├── services/             # api, authService, applicationService, assistantService, checklistService, translateService, voiceService
│       ├── components/           # Layout shell, feature widgets, UI primitives
│       ├── context/              # AuthContext & AppContext
│       ├── hooks/                # usePageTranslation, useVoiceRecorder
│       ├── data/                 # 11 locales, 17 checklist templates, civic hub & mock data
│       └── types/                # Shared TypeScript interfaces
├── supabase/
│   ├── migrations/               # 0001..0004 (13 tables, RLS policies, indexes, triggers)
│   ├── seed/                     # 7 draft/unpublished JSON files + guarded dev_demo.sql
│   └── tests/                    # 3 SQL verification suites
└── prototype/                    # Read-only UI prototype reference
```

---

## Local Installation & Setup

### Prerequisites

- **Node.js** 20+ (built-in `fetch` and `node:test`)
- **npm**
- *(Optional)* A Supabase project for live Auth / tracker persistence
- *(Optional)* A Sarvam AI API key (not required when `SARVAM_MOCK=true`)

### 1. Backend Setup (repository root)

```powershell
Copy-Item .env.example .env
npm install

# Run safely without paid Sarvam AI calls
$env:SARVAM_MOCK="true"
npm run dev
```

- `npm start` runs `node backend/server.js` (default port `3000`).
- `npm run dev` runs `node --env-file-if-exists=.env backend/server.js`.

### 2. Frontend Setup (`frontend/`)

```powershell
cd frontend
Copy-Item .env.example .env.local
# Edit .env.local with your API URL, Supabase project URL, and publishable/anon key
npm ci
npm run dev
```

Vite serves the frontend on `http://localhost:5173`.

### 3. Tests, Typecheck & Offline Seed Validation

```powershell
# Backend test suite (run from repository root)
npm test

# Offline catalog seed dry-run validator (zero database writes)
node backend/scripts/seed.js --dry-run --seed-dir supabase/seed

# Standalone Sarvam AI mock check
$env:SARVAM_MOCK="true"
node sarvam-ai/test.mjs

# Frontend TypeScript check and production build
npm run typecheck --prefix frontend
npm run build --prefix frontend
```

---

## Environment Variables

Copy [`.env.example`](.env.example) → `.env` (backend) and [`frontend/.env.example`](frontend/.env.example) → `frontend/.env.local` (frontend). **Never commit `.env` or `.env.local`.**

### Backend (`.env`)

| Variable | Default / Example | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Express listening port |
| `TRUST_PROXY` | `false` | Express `trust proxy` setting (use `1` behind Vercel proxy) |
| `CORS_ALLOWED_ORIGINS` | *(optional)* | Extra comma-separated exact origins alongside `http://localhost:5173` and `https://civicstep-v1.vercel.app` (never `*`) |
| `SARVAM_API_KEY` | *(secret)* | Server-side Sarvam AI key (unused when `SARVAM_MOCK=true`) |
| `SARVAM_MOCK` | `false` | Set `"true"` for deterministic mock responses without paid calls |
| `SARVAM_TRANSCRIBE_TIMEOUT_MS` | `30000` | Overall Sarvam STT timeout (ms) |
| `SARVAM_TRANSLATE_CACHE_MAX` | `500` | Translation cache max LRU entries |
| `SARVAM_TRANSLATE_CACHE_TTL_MS` | `3600000` | Translation cache TTL (ms) |
| `FFPROBE_PATH` | `ffprobe` | Optional override (precedence: `FFPROBE_PATH` → bundled `@ffprobe-installer/ffprobe` → system `PATH`) |
| `FFPROBE_TIMEOUT_MS` | `5000` | FFprobe inspection deadline (ms) |
| `RATE_LIMIT_MAX_REQUESTS` | `30` | In-memory per-instance limit for paid AI endpoints |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Rate-limit window (ms) |
| `RATE_LIMIT_MAX_KEYS` | `10000` | Rate-limit bucket map cap |
| `SUPABASE_URL` | `https://your-project-ref.supabase.co` | Supabase project URL |
| `SUPABASE_ANON_KEY` | `your-supabase-anon-key` | Publishable/anon key sent with caller JWT for RLS-enforced CRUD |
| `SUPABASE_SERVICE_ROLE_KEY` | *(admin secret)* | **Seed CLI (`backend/scripts/seed.js`) only.** Never used by citizen APIs or exposed to clients |

### Frontend (`frontend/.env.local`)

| Variable | Example | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:3000` | Backend API base URL (`https://civicstep-xi.vercel.app` in production) |
| `VITE_API_BASE_URL` | `http://localhost:3000` | Optional fallback read by `frontend/src/services/api.ts` |
| `VITE_SUPABASE_URL` | `https://your-project-ref.supabase.co` | Supabase project URL for Auth REST calls |
| `VITE_SUPABASE_ANON_KEY` | `your-supabase-publishable-key` | Client-safe publishable/anon key (never a secret/service-role key) |

---

## Supabase Authentication & Database Architecture

### Authentication Flow
- The frontend calls Supabase Auth REST (`/auth/v1/signup`, `/auth/v1/token`, `/auth/v1/recover`, `/auth/v1/logout`) directly via [`frontend/src/services/authService.ts`](frontend/src/services/authService.ts).
- Signup and password-recovery calls pass `?redirect_to=` derived dynamically from `window.location.origin`.
- Returned `#access_token=...` hash fragments are stripped from the address bar immediately via `window.history.replaceState` and validated against `GET /auth/v1/user` before saving a session.
- HTTP `401` responses from backend APIs trigger a single-shot token refresh and retry (`_retried: true`).
- Email rate-limit responses (`429` / `over_email_send_rate_limit`) and `AbortError` cancellations surface friendly messages without automatic retries or duplicate submissions.

> **Demo Auth Note (Email Confirmation & SMTP):** In temporary hackathon demo setups where Supabase **Confirm Email** is disabled in the Dashboard to avoid built-in email rate limits, user email ownership is **not** verified at signup. That setting is a Dashboard-level toggle (not tracked in Git). Before restoring Confirm Email for public production use, configure a **custom SMTP provider** and ensure Supabase **Site URL** and **Redirect URLs** allowlist your exact frontend origins.

### Database Schema (`supabase/migrations/0001..0004`)
- **13 tables:** 7 public catalog tables (`official_sources`, `services`, `service_offices`, `government_schemes`, `eligibility_rules`, `required_documents`, `application_steps`) and 6 owner-only user tables (including `public.applications`).
- **Security:** `private` non-exposed schema, **31 RLS policies** (active-session checks), **16 custom indexes**, **10 `updated_at` triggers**, and **3 SQL verification suites** in `supabase/tests/`.
- **Seed data status (`supabase/seed/`):** Validated offline with `seed.js --dry-run` — **23** records marked `readyUnpublished` (`is_active: false`, `is_published: false`), **155** records marked `draftOnly`, and **0** `readyPublished`. `dev_demo.sql` includes a `RAISE EXCEPTION` safety guard.

---

## API Endpoint Overview

Verified directly from [`backend/server.js`](backend/server.js). Responses use `{ "status": "success", "data": ... }` (or `{ "status": "success", "message": ... }` for health) and `{ "status": "error", "message": "..." }` on errors.

| Method & Path | Auth / Limits | Purpose & Key Constraints |
| --- | --- | --- |
| `GET /api/health` | Public | Returns backend liveness (`200`). |
| `POST /api/assistant/chat` | Rate-limited | Conversational Q&A via Sarvam AI (`message` max `2000` chars). |
| `POST /api/checklists/generate` | Rate-limited | Generates a starter document checklist via Sarvam AI (`documentName` 2–100 chars; up to 10 unchecked items). |
| `POST /api/assistant/translate-ui` | Rate-limited | Translates UI label maps into any of the 11 supported locales (LRU + TTL cached). |
| `POST /api/voice/speak` | Rate-limited | Text-to-speech via Sarvam Bulbul v4 Flash (`audioBase64`). |
| `POST /api/voice/transcribe` | Rate-limited | Speech-to-text via Sarvam Saaras v4 (`multipart/form-data`, field `audio`, max **30 s** via FFprobe). |
| `POST /api/eligibility/check` | Public (pure) | Deterministic 3-question demo eligibility check (`role`, `income`, `area`) returning `likely_match`, `insufficient_info`, or `not_match` with explicit demo disclaimer. |
| `GET /api/applications` | Bearer JWT | Lists only the authenticated caller's rows (optional `?stage=`). |
| `POST /api/applications` | Bearer JWT | Creates an application (`service_id`: `income-cert` or `aadhaar`, `reference_no`, `submitted_at`, optional `scheme_id`, `stage`, `expected_date`, `notes`). `user_id` is derived strictly from verified `/auth/v1/user` (client `user_id` rejected `400`). |
| `PATCH /api/applications/:id` | Bearer JWT | Updates allowlisted fields (`stage`, `expected_date`, `next_action_i18n`, `notes`) for caller-owned UUID rows. |
| `DELETE /api/applications/:id` | Bearer JWT | Deletes a caller-owned application row by UUID. |

Allowed `stage` values match the database `CHECK` constraint: `submitted`, `verification`, `approval`, `ready`.

---

## Privacy & Security Practices

- **Zero document uploads:** `DocScan` analyzes document clarity, resolution, and file size strictly in the browser.
- **No `service_role` in citizen paths:** Citizen CRUD forwards the caller's real Supabase JWT plus the publishable/anon key to PostgREST so PostgreSQL RLS enforces per-user isolation.
- **Server-side AI keys:** `SARVAM_API_KEY` stays strictly on the backend and is unused when `SARVAM_MOCK=true`.
- **Exact-origin CORS:** Allows configured origins without wildcard `*`.
- **Safe URL callbacks:** OAuth/email redirect hash tokens are removed from the address bar immediately and verified with Supabase Auth before persisting.
- **FFprobe license notice:** See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for `@ffprobe-installer` license and corresponding-source details.

---

## Known Limitations & Current MVP Status

- **Draft/unpublished catalog data:** Catalog seed records remain unpublished (`0` `readyPublished`); users should confirm all official rules, fees, and timelines on `.gov.in` / `.nic.in` portals.
- **Limited tracked service IDs:** Application tracker persistence currently supports the seeded MVP service IDs `income-cert` and `aadhaar`.
- **Demo eligibility evaluator:** `backend/eligibility.js` uses 3 questionnaire answers over 6 demo schemes and returns `insufficient_info` when entitlement cannot be established (for example, PM-JAY / SECC eligibility).
- **Local-only citizen tools:** Checklists, DigiLocker progress, renewals, and family profiles persist in browser `localStorage` rather than syncing across devices.
- **Password reset completion UI:** `/forgot-password` triggers Supabase recovery emails and the callback strips/verifies returned tokens, but a dedicated "Set new password" screen is not yet implemented.
- **Deployment domain check:** Ensure the `https://civicstep-v1.vercel.app` Vercel domain points to the latest `main` deployment with Production `VITE_API_URL`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` configured.
- **Rate-limit scope:** Backend AI rate limiting is in-memory per serverless instance.
- **Temporary demo auth setting:** Restoring Supabase Confirm Email requires configuring custom SMTP first.

---

## Future Improvements

- Complete human verification and publish curated catalog/scheme records to Supabase.
- Add a dedicated password-update screen (`/reset-password`) for the recovery flow.
- Sync checklists, family profiles, and renewal reminders across devices via existing Supabase user tables.
- Expand verified `service_id` coverage and database-backed eligibility rules.
- Replace in-memory rate limiting with a distributed store for serverless deployments.
- Add custom SMTP and re-enable Confirm Email for public production use.
- Add automated end-to-end browser tests and code-split the main frontend bundle (currently triggers a Vite `>500 kB` chunk warning).

---

## Team & Contributors

Contributors verified from Git commit history on `main`:

- **mahithreddy0408**
- **Hibruh-codah**
- **Kalyan Chakravarthi**

---

*Built for the Sarvam AI Hackathon. Always confirm official procedures on authorized government portals.*
