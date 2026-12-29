# CivicStep (Enhanced v2)

Multilingual civic guidance platform built for the Sarvam AI Hackathon to help citizens navigate Indian government services, prepare & share document checklists, track expiry/renewals, locate nearby centers, check DigiLocker readiness, manage family profiles, verify document clarity locally, and ask questions in 11 Indian languages.

- **Frontend:** https://civicstep-v1.vercel.app
- **Backend API:** https://civicstep-xi.vercel.app
- **UI Prototype (reference):** https://civicstep-prototype.vercel.app
- **Repository branch:** `main` (v2 Enhanced; backup snapshot preserved on `feature/checklist`)

> **Status note:** CivicStep is a hackathon project, not an official government portal. Catalog seed data is draft-only, and client-side features (Checklists, DigiLocker progress, Expiry & Renewals, Family Profiles, DocScan) store data 100% locally in the browser with zero document uploads.

---

## 1. Problem Statement & Overview

Citizens frequently face fragmented portals, unfamiliar bureaucratic acronyms, language barriers, and rejected paperwork when applying for basic government services and welfare schemes. CivicStep brings the core guidance flow into one multilingual web application:

- Plain-language service and scheme discovery across **11 Indian languages** (`en-IN`, `hi-IN`, `bn-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `mr-IN`, `od-IN`, `pa-IN`, `ta-IN`, `te-IN`).
- Voice and text Q&A powered by **Sarvam AI** (with deterministic mock mode and browser fallbacks).
- Privacy-preserving **local-only document pre-checks** in the browser (`DocScanPage.tsx` — zero files uploaded).
- Quick 3-question demo eligibility check with explicit uncertainty and official-portal disclaimers.
- Application tracker UI (currently `localStorage`) alongside newly implemented backend `/api/applications` CRUD APIs prepared for Supabase PostgreSQL + RLS.

---

## 2. Enhanced v2 Features

### Navigation & Design System
- **Redesigned Task-Based Sidebar:** Regrouped into **Explore** (`Home`, `Public Services`, `Form Helper`), **My Documents** (`Checklist`, `DocScan`, `DigiLocker Guide`, `Expiry & Renewals`), **Household & Tracking** (`Family Profiles`, `Find a Center`, `Status Tracker`), and **Overview** (`Insights`, hidden in Simple Mode).
- **Hover-to-Expand + Pin Toggle Sidebar:** Compact `68px` icon rail by default that smoothly expands on hover and includes a pin/collapse toggle in both the sidebar header and topbar (persisted in `localStorage`).
- **Quick Jump Command Palette (`Ctrl+K` / `Cmd+K`):** Keyboard-first launcher accessible globally or from the Topbar to jump straight to any page, document checklist, or local center.
- **Refined Soft Slate Mist Light Theme & Dark Mode:** Layered `#e4ebf2` canvas, `#f0f4f8` chrome, crisp elevated `#fcfdfe` cards with inner specular highlights, refined badges, tactile buttons, and subtle custom scrollbars.
- **Home Page Personal Hub:** Dynamic strip below Quick Actions that surfaces active checklist progress, upcoming/expired renewal badges, DigiLocker wallet readiness, and saved family profiles.

### Citizen Features

| Feature | Route / Status | Notes |
| --- | --- | --- |
| **Document Checklist Builder** | `/checklist` (Implemented) | 17 searchable default templates + a `My Documents` section for user-created / saved checklists; Sarvam AI generates document-specific starter checklists, every new item starts unchecked, users can add their own items, and default templates can be added to `My Documents`. Includes progress, `All`/`Pending`/`Ready` filters, print view, `DigiLocker` badges, Family member assignment, and `localStorage` persistence. |
| **WhatsApp / SMS Share Pack** | Inside `/checklist` (Implemented) | One-tap share modal generating formatted checklists with official `.gov.in` links for **WhatsApp**, **SMS**, or clipboard copy. |
| **DigiLocker Guide** | `/digilocker` (Implemented) | Searchable guide separating **Instant Digital** (fetch online), **Hybrid**, and **Office Visit Required** documents with a saved-in-DigiLocker readiness progress bar. |
| **Expiry & Renewals** | `/renewals` (Implemented) | Tracks document expiry dates with KPI counters (`Expired`, `Due in 30 days`, `Due in 90 days`, `Up to date`), quick-add presets, Family Profile owner dropdown, `+1 year renewed` action, and direct links to renewal checklists. |
| **Find a Center** | `/offices` (Implemented) | Local center finder (Aadhaar Seva Kendra, PSK, RTO, MeeSeva/CSC, Tehsildar, Municipal, Ration Office, Sub-Registrar) with saved city/PIN, one-tap **Google Maps** directions, timings, tips, and checklist shortcuts. |
| **Family Profiles** | `/family` (Implemented) | Manage household members with age group, state, and tags; shows tailored document recommendations plus live assigned checklist and due-soon renewal counts. |
| **Public Services** | `/services` (Implemented) | Searchable catalog with fees, timelines, required docs, listen support, and official portal links. |
| **Local-Only DocScan** | `/docscan` (Implemented) | Runs client-side in the browser; checks blur, resolution, and file size with zero uploads. |
| **Form Helper** | `/form-helper` (Implemented) | Plain-language explanations and common mistakes for acronyms and fields (IFSC, EWS, VID, etc.). |
| **CoPilot Chat & Voice** | `/` (Implemented) | Multilingual voice/text Q&A across 11 Indian languages backed by Sarvam AI (with deterministic mock mode and browser fallbacks). |
| **Application Tracker UI** | `/tracker` (Local-only) | Persists to `localStorage` (`civicstep_tracker_records`); backend `/api/applications` CRUD APIs prepared for Supabase PostgreSQL + RLS. |
| **Insights** | `/insights` (Implemented) | Usage overview metrics (hidden in Simple Mode). |
| **Authentication** | Local demo fallback | `/api/auth/*` endpoints are not implemented yet; `authService.ts` falls back to `localStorage` demo accounts. |

---

## 3. Architecture Overview

```text
React + Vite SPA (frontend/, https://civicstep-v1.vercel.app)
   │  CORS (exact-origin allowlist)
   ▼
Express 5 API (index.js → backend/server.js, https://civicstep-xi.vercel.app)
   ├── Sarvam AI module (sarvam-ai/sarvam.mjs)
   │     ├── Chat (sarvam-105b-conversations)
   │     ├── STT  (saaras:v4)  ◄── FFprobe validation (backend/audio-duration.js)
   │     ├── TTS  (bulbul:v4-flash, speaker: simran_en_customer)
   │     └── Text translation (bounded LRU + TTL cache)
   ├── Pure eligibility evaluator (backend/eligibility.js)
   └── Supabase PostgREST client (backend/supabase.js, Node fetch)
         └── Verifies caller JWT via GET /auth/v1/user
         └── Forwards caller JWT + SUPABASE_ANON_KEY to /rest/v1/applications (RLS enforced)
```

---

## 4. Technology Stack

- **Root / Backend:** Node.js (CommonJS, built-in `fetch` and `node:test`), `express@^5.3.0`, `multer@^2.5.0`, `sarvamai@^1.1.25`, `@ffprobe-installer/ffprobe@2.1.2`
- **Frontend (`frontend/`):** React `^19.0.0`, TypeScript `^5.7.3`, Vite `^6.2.0`, Tailwind CSS `^4.0.9`, `react-router-dom@^7.2.0`, `framer-motion@^12.4.0`, `lucide-react@^0.475.0`
- **Database (schema prepared):** Supabase PostgreSQL (4 SQL migrations, 13 tables, 31 RLS policies, 16 indexes, 10 `updated_at` triggers)
- **Hosting:** Two separate Vercel projects from `mahithreddy0408/civicstep` (`pr6-resolution`): frontend (`frontend/`) and backend Express serverless entry (`.`, root `index.js`)

---

## 5. Repository Structure

```text
civicstep/
├── index.js                    # Root Express entry discovered by Vercel
├── vercel.json                 # Bundles @ffprobe-installer/linux-x64/** into index.js
├── package.json                # Backend scripts & dependencies
├── .env.example                # Backend & Supabase env var template (no secrets)
├── THIRD_PARTY_NOTICES.md      # FFprobe wrapper/binary licenses & source-gap notes
├── backend/
│   ├── server.js               # Express 5 routes, CORS, Multer, rate limiter, errors
│   ├── supabase.js             # Zero-dep PostgREST/Auth fetch client & validators
│   ├── eligibility.js          # Pure 3-question demo eligibility evaluator
│   ├── audio-duration.js       # FFprobe wrapper (metadata + packet scan + timeouts)
│   ├── scripts/                # Catalog seed validator & idempotent PostgREST CLI
│   └── tests/                  # node:test unit & HTTP integration suites
├── sarvam-ai/
│   ├── sarvam.mjs              # Sarvam AI SDK integration & mock mode
│   └── test.mjs                # Standalone Sarvam mock/smoke check
├── frontend/                   # React 19 + Vite SPA (civicstep-v1)
│   ├── .env.example            # Frontend env var template (VITE_API_URL)
│   ├── package.json            # Frontend scripts & dependencies
│   ├── vercel.json             # SPA rewrite config
│   └── src/                    # Pages, components, context, services, i18n, mock data
├── supabase/
│   ├── migrations/             # 0001..0004 (13 tables, RLS, indexes, triggers)
│   ├── seed/                   # 7 draft-only JSON files (176 rows) + guarded dev_demo.sql
│   └── tests/                  # 3 SQL verification suites
└── prototype/                  # Reference UI prototype (read-only)
```

---

## 6. Local Development Setup

### Backend (repository root)

```powershell
# 1. Copy environment template and configure values locally (never commit .env)
Copy-Item .env.example .env

# 2. Install backend dependencies
npm install

# 3. Run in safe mock mode (no paid Sarvam calls)
$env:SARVAM_MOCK="true"
npm run dev
```

`npm start` runs `node backend/server.js`; `npm run dev` runs `node --env-file-if-exists=.env backend/server.js` (default port `3000`).

### Frontend (`frontend/`)

```powershell
cd frontend
Copy-Item .env.example .env.local
# Confirm VITE_API_URL=http://localhost:3000
npm ci
npm run dev
```

Vite serves the frontend on `http://localhost:5173`.

---

## 7. Environment Variable Configuration

Refer to [.env.example](.env.example) (backend) and [frontend/.env.example](frontend/.env.example) (frontend). Never commit `.env` or `.env.local`, and never expose secret keys in client code or logs.

### Backend (`.env.example`)

| Variable | Default / Example | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Express listening port |
| `TRUST_PROXY` | `false` | Express `trust proxy` setting (use `1` behind Vercel proxy) |
| `CORS_ALLOWED_ORIGINS` | *(optional)* | Extra comma-separated exact origins allowed alongside `http://localhost:5173` and `https://civicstep-v1.vercel.app` (never `*`) |
| `SARVAM_API_KEY` | *(secret)* | Server-side Sarvam AI key (unused when `SARVAM_MOCK=true`) |
| `SARVAM_MOCK` | `false` | Must be `"true"` strictly to enable mock AI responses |
| `SARVAM_TRANSCRIBE_TIMEOUT_MS` | `30000` | Overall Sarvam STT timeout |
| `SARVAM_TRANSLATE_CACHE_MAX` | `500` | Translation cache max LRU entries |
| `SARVAM_TRANSLATE_CACHE_TTL_MS` | `3600000` | Translation cache TTL (ms) |
| `FFPROBE_PATH` | `ffprobe` | Explicit FFprobe binary override (precedence: `FFPROBE_PATH` → bundled `@ffprobe-installer/ffprobe` → system `PATH`) |
| `FFPROBE_TIMEOUT_MS` | `5000` | FFprobe inspection deadline (ms) |
| `RATE_LIMIT_MAX_REQUESTS` | `30` | In-memory per-instance rate limit for paid AI endpoints |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Rate-limit window (ms) |
| `RATE_LIMIT_MAX_KEYS` | `10000` | Rate-limit bucket map cap |
| `SUPABASE_URL` | *(project URL)* | Supabase project URL (`https://...`; local `http://localhost` / `127.0.0.1` allowed for dev/tests) |
| `SUPABASE_ANON_KEY` | *(public anon key)* | Required with caller Bearer JWT for RLS-enforced `/api/applications` requests |
| `SUPABASE_SERVICE_ROLE_KEY` | *(admin secret)* | **Seed CLI (`backend/scripts/seed.js`) only.** Never read or used by citizen CRUD APIs or exposed to the frontend |

### Frontend (`frontend/.env.example`)

- `VITE_API_URL` — Backend base URL (e.g., `http://localhost:3000` locally or `https://civicstep-xi.vercel.app` in production).
- `VITE_API_BASE_URL` — Supported fallback read by `frontend/src/services/api.ts`.

---

## 8. Backend API Endpoint Reference

All JSON endpoints use the envelope `{ "status": "success", "data": ... }` (or `{ "status": "success", "message": ... }` for health) and `{ "status": "error", "message": "..." }` on errors.

| Method & Path | Auth / Limits | Request | Response / Notes |
| --- | --- | --- | --- |
| `GET /api/health` | Public | — | `200 { status: "success", message: "CivicStep backend is running!" }` |
| `POST /api/assistant/chat` | Rate-limited | `{ "message": string }` | `200 { status: "success", data: { reply } }` (`400` invalid input, `502` provider failure) |
| `POST /api/checklists/generate` | Rate-limited | `{ "documentName": string }` (2–100 characters) | Sarvam-generated document checklist; all items are returned as uncompleted app tasks (`400` invalid name, `502` provider failure) |
| `POST /api/assistant/translate-ui` | Rate-limited | `{ "labels": Record<string, string>, "language": string }` | Max 50 labels, 500 chars each; 11 supported locales; `200 { status: "success", data: translatedLabels }` |
| `POST /api/voice/speak` | Rate-limited | `{ "text": string, "language"?: string }` | Max 2500 chars; default `en-IN`; `200 { status: "success", data: { audioBase64 } }` |
| `POST /api/voice/transcribe` | Rate-limited | `multipart/form-data`, field `audio` | Max **4 MB**, max **30 s** (FFprobe verified); `audio/wav`, `audio/x-wav`, `audio/mpeg`, `audio/mp4`, `audio/webm`, `audio/ogg`, `audio/aac`; `200 { status: "success", data: { transcript } }`, `413` oversized, `422` unverifiable audio, `400` >30s/unsupported, `504` timeout |
| `POST /api/eligibility/check` | Public (pure) | `{ "role"?, "income"?, "area"? }` | Allowed enums: `role` (`student`, `farmer`, `woman`, `senior`), `income` (`low_income`, `middle_income`, `other`), `area` (`rural`, `urban`). Returns `{ isDemoEstimate, dataSource, disclaimer, answers, summary, results }`. |
| `GET /api/applications` | Bearer JWT + Supabase env | Optional `?stage=` | Lists caller's rows ordered by `last_update.desc` (`503` unconfigured, `401` missing/invalid JWT, `400` bad stage, `502` malformed upstream, `504` timeout) |
| `POST /api/applications` | Bearer JWT + Supabase env | `{ service_id, reference_no, submitted_at, scheme_id?, stage?, expected_date?, next_action_i18n?, notes? }` | `201` with created row; `user_id` set strictly from verified `/auth/v1/user` (client `user_id` rejected `400`); `409` duplicate (`23505`), `400` missing FK (`23503`) |
| `PATCH /api/applications/:id` | Bearer JWT + Supabase env | Allowlisted: `{ stage?, expected_date?, next_action_i18n?, notes? }` | `:id` must be UUID; sets `last_update` server-side; `200` updated row or `404` when absent/hidden by RLS |
| `DELETE /api/applications/:id` | Bearer JWT + Supabase env | — | `:id` must be UUID; `200 { status: "success", data: { id, deleted: true } }` or `404` when absent/hidden by RLS |

Database `stage` values strictly match the SQL `CHECK` constraint: `submitted`, `verification`, `approval`, `ready`.

---

## 9. Sarvam AI Integration & Mock Mode

`sarvam-ai/sarvam.mjs` uses `sarvamai@1.1.25` strictly server-side:

- **Chat:** `sarvam().chat.completionsV2({ model: "sarvam-105b-conversations", ... })`
- **Speech-to-Text:** `sarvam().speechToText.transcribe({ model: "saaras:v4", mode: "transcribe", ... })` with timeout, retry (`maxRetries: 1`), abort handling, and stream cleanup
- **Text-to-Speech:** `sarvam().textToSpeech.convert({ model: "bulbul:v4-flash", speaker: "simran_en_customer", ... })`
- **Translation:** `sarvam().text.translate(...)` with bounded LRU + TTL cache and in-flight deduplication

When `SARVAM_MOCK === "true"`, **no paid provider calls are made** and deterministic mock responses are returned:
- Chat → `` `Mock answer to: ${message}` ``
- STT → `"Mock transcript"`
- TTS → empty buffer (`audioBase64: ""`)
- Translate → `` `[${normalizedLanguage}] ${text}` `` (English returned unchanged)

Do not treat mock responses as real Sarvam AI outputs. Deployed backend smoke tests on `https://civicstep-xi.vercel.app` (health, chat, and 1-second silent WAV STT) passed under `SARVAM_MOCK=true`.

---

## 10. Eligibility Engine & Demo Limitations

`backend/eligibility.js` is a pure, deterministic demo evaluator over the 6 schemes from `frontend/src/data/mockCivicData.ts` (`sch-pm-kisan`, `sch-nsp`, `sch-ujjwala`, `sch-pmjay`, `sch-pmay`, `sch-vayo`):

- Returns `likely_match`, `insufficient_info`, or `not_match` — never arbitrary percentage match scores.
- Every response includes `isDemoEstimate: true`, `dataSource: "demo_mvp_unverified"`, `missingInfo`, and an official-portal verification disclaimer.
- `sch-pmjay` (Ayushman Bharat PM-JAY) never rejects applicants based on profile alone; it returns `insufficient_info` because beneficiary/SECC entitlement is not collected by the 3-question form.
- Official scheme rules are **not** yet backed by verified Supabase `eligibility_rules` rows.

---

## 11. Supabase Integration Status

- **Prepared database schema (`supabase/migrations/0001..0004`):** 13 tables (7 public catalog tables, 6 owner-only user tables), `private` non-exposed helper schema, active-session RLS checks (`private.is_current_auth_session_active()`), 31 RLS policies, 16 indexes, 10 `updated_at` triggers, and 3 SQL test files.
- **Seed data (`supabase/seed/`):** 7 draft-only catalog JSON files (176 rows, all `is_active: false` / `is_published: false`) plus a guarded `dev_demo.sql` script (`RAISE EXCEPTION` safety guard). Dry-run validator CLI: `node backend/scripts/seed.js --dry-run --seed-dir supabase/seed`.
- **Backend APIs (`backend/supabase.js` + `backend/server.js`):** Implemented and verified with 11 mocked-`fetch` tests (auth gate, JWT forwarding, RLS-safe errors, `502` malformed-response checks, `504` body-read timeouts, zero `service_role` usage).
- **Still pending (NOT yet connected end-to-end):**
  1. Setting `SUPABASE_URL` and `SUPABASE_ANON_KEY` on the deployed Vercel backend (`GET /api/applications` currently returns `503 "Application storage is not configured."`).
  2. Live authenticated database verification using a real Supabase Auth JWT and active `auth.sessions` row.
  3. Reconciling frontend `TrackerPage.tsx` mismatches (`localStorage`, free-text `serviceTitle` instead of required `service_id` FK, `ApplicationStatus` 5 values vs DB `stage` 4 values, and fake local auth tokens).
  4. Human verification and publication of draft catalog seed records before querying published catalog data.

---

## 12. Running Tests & Builds

```powershell
# Backend unit & HTTP integration suite (sequential, mocked FFprobe/Sarvam/Supabase)
npm test

# Standalone Sarvam mock check
$env:SARVAM_MOCK="true"
node sarvam-ai/test.mjs

# Offline catalog seed dry-run validator (zero DB writes)
node backend/scripts/seed.js --dry-run --seed-dir supabase/seed

# Frontend TypeScript check and production build
npm run typecheck --prefix frontend
npm run build --prefix frontend
```

Latest verified backend test run on the tracked test files (`pr6-resolution`): `86` tests, `6` suites — `85` passed, `0` failed, `1` skipped (POSIX `0700`/`0600` permissions test skipped on Windows). Local working trees that include the untracked `backend/tests/seed.test.js` file will run `19` additional seed-validator tests (`105` total in that local tree); those `19` tests are not part of the pushed branch.

---

## 13. Deployment Architecture

Two independent Vercel projects track `mahithreddy0408/civicstep` on branch `pr6-resolution`:

1. **Frontend (`civicstep-v1`):** Root directory `frontend/`, built with Vite (`dist/`), SPA rewrites via `frontend/vercel.json`, configured with `VITE_API_URL=https://civicstep-xi.vercel.app`.
2. **Backend (`civicstep-xi`):** Root directory `.`, serverless Express entry [index.js](index.js) mounting [backend/server.js](backend/server.js), configured via [vercel.json](vercel.json) to bundle `@ffprobe-installer/linux-x64/**`.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for verified `@ffprobe-installer` license details (`LGPL-2.1` wrapper vs `GPL-3.0` standalone binaries), missing tarball `LICENSE` files, and the upstream corresponding-source gap if binaries are ever redistributed.
