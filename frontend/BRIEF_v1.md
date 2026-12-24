# CivicStep Frontend — Version v1 Brief

**Version:** `v1` (branch: `frontend`)  
**Repository:** https://github.com/mahithreddy0408/civicstep  
**Live v1 App:** https://civicstep-v1.vercel.app  
**Stack:** React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router v7, Framer Motion, Lucide Icons  
**Design System:** Civic Trust & Governance shell with Light/Dark theme, Plain Words toggle, Simple Mode, and responsive sidebar/mobile drawer  
**Status:** Production build verified (`tsc --noEmit` + `vite build` pass cleanly)

---

## What Was Built in v1

### 1. Application Shell & Auth (Protected SPA)
- Lazy-loaded routes with `AppShell`, `Sidebar`, `Topbar`, `MobileDrawer`, and `ProtectedRoute`.
- Public auth screens: `/login`, `/signup`, `/forgot-password` with `AuthBrandPanel`.
- Token-aware API client (`src/services/api.ts`) reading `VITE_API_URL` / `VITE_API_BASE_URL` and attaching `Authorization: Bearer <token>`.
- Automatic local fallback auth so the UI works end-to-end before remote auth is live.

### 2. All 10 Product Routes (13 Screens Total)
| Route | Page | Purpose |
| :--- | :--- | :--- |
| `/` | `HomePage` | Overview stats, active journey resume card, checklist status, quick actions |
| `/services` | `ServicesPage` | Searchable civic services catalog with required docs, fees, official links |
| `/schemes` | `SchemesPage` | Government scheme discovery with category & eligibility tags |
| `/voice` | `VoicePage` | Voice assistant UI with Sarvam AI STT/TTS integration & browser Web Speech fallback |
| `/docscan` | `DocScanPage` | **Local-only** document pre-check (never uploads bytes off-device) |
| `/office-ready` | `OfficeReadyPage` | Office visit readiness checklist |
| `/form-helper` | `FormHelperPage` | Step-by-step plain-language form filling guide |
| `/copilot` | `CoPilotPage` | AI civic chat assistant (`POST /api/chat` with local fallback) |
| `/tracker` | `TrackerPage` | Application status & deadline tracker |
| `/insights` | `InsightsPage` | Journey insights & summary metrics |

### 3. 11 Indian Languages (Sarvam AI Compatible)
Full locale definitions in `src/data/locales.ts` and dictionaries in `src/data/translations/`:
- `en-IN` (English — India), `hi-IN` (Hindi), `bn-IN` (Bengali), `gu-IN` (Gujarati), `kn-IN` (Kannada), `ml-IN` (Malayalam), `mr-IN` (Marathi), `od-IN` (Odia; speech fallback `or-IN`), `pa-IN` (Punjabi), `ta-IN` (Tamil), `te-IN` (Telugu).
- Built-in `ListenButton` using `voiceService.speak()` across screens.

### 4. Deployment Readiness
- Added `frontend/vercel.json` with SPA rewrites (`/(.*)` → `/index.html`) so deep links never 404 on refresh.
- Verified clean TypeScript check and Vite production bundle (`dist/`).

---

## Note for Backend (K)

### What I Built (v1)
- Complete frontend UI for all 10 protected routes + 3 auth screens, typed domain models in `src/types/civic.ts` (`User`, `AuthSession`, `Service`, `Scheme`, `ActiveJourney`, `ChecklistItem`, `DocCheckResult`, `ApplicationRecord`, `ChatMessage`).
- Full 11-language locale config matching Sarvam AI codes (`en-IN`, `hi-IN`, `bn-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `mr-IN`, `od-IN`, `pa-IN`, `ta-IN`, `te-IN`).
- `DocScanPage` runs 100% client-side (zero document bytes sent to backend).
- `voiceService.ts` and `CoPilotPage.tsx` are ready for live Sarvam AI responses and gracefully fall back locally if the backend is offline.

### What You Can Do Specifically Right Now
1. **Align TTS language list & payload shape**:
   - The frontend calls `POST /api/tts` with `{ text, languageCode }` and expects `{ audioBase64?: string, audioUrl?: string }`.
   - The prototype `app/api/tts/route.ts` currently supports only 5 languages (`en-IN`, `hi-IN`, `te-IN`, `kn-IN`, `ta-IN`), expects `{ text, lang }`, and returns `{ audio }`. Expand `LANGS` to all 11 locales (noting Odia `od-IN`) and confirm one contract with M.
2. **Stand up core Sarvam AI services**:
   - **STT**: accept audio blob (`recording.webm`) + `languageCode`, return `{ transcript }`.
   - **Chat/CoPilot**: accept `{ message, locale }`, return `{ reply }` grounded in verified scheme/service rules.
3. **Database & Eligibility**:
   - Populate `official_sources`, `government_schemes`, `eligibility_rules`, `required_documents`, and `application_steps` (and expose `user_preferences` for `lang`).
   - Connect your `eligibility.ts` rule engine so schemes/services return real eligibility matches instead of mock tags.
4. **Auth & Persistence**:
   - Provide real user signup/login/logout/password-reset backing (e.g., Supabase Auth) and application tracker persistence.

### What I Will Do Next (v2 Frontend)
- Replace remaining mock arrays in `src/data/mockCivicData.ts` with live API queries for Services, Schemes, Eligibility check, Active Journey checklist, and Application Tracker.
- Sync user `preferredLocale` with `user_preferences` in the DB once authenticated.
- Add richer loading skeletons, retry states, and server error banners mapped to your real error codes.

---

## Note for Server Handler (M)

### What I Built (v1)
- Centralized HTTP client in `src/services/api.ts`:
  - Reads `VITE_API_URL` (fallback `VITE_API_BASE_URL`).
  - Sends `Accept: application/json`, `Content-Type: application/json` (or `FormData` for `/api/stt`), and `Authorization: Bearer <token>` when signed in.
  - 12s default timeout (`8s` for TTS, `15s` for STT, `10s` for Chat).
  - Throws typed `ApiError(status, message, data)` reading `payload.message` on non-2xx responses.
- Frontend works standalone right now via local dev fallback auth, browser Web Speech TTS/STT, and local CoPilot answers whenever `VITE_API_URL` is unset or unreachable.

### Exact Endpoints You Can Wire Up Right Now
| Method & Path | Request Body | Expected Response | Timeout |
| :--- | :--- | :--- | :--- |
| `POST /api/auth/login` | `{ email, password }` | `{ user, token, expiresAt }` (`AuthSession`) | 12s |
| `POST /api/auth/signup` | `{ fullName, email, password, phone?, state?, preferredLocale? }` | `{ user, token, expiresAt }` (`AuthSession`) | 12s |
| `POST /api/auth/forgot-password` | `{ email }` | `{ ok: boolean, message: string }` | 12s |
| `POST /api/auth/logout` | *(empty, Bearer token header)* | `200 OK` | 12s |
| `POST /api/tts` | `{ text, languageCode }` | `{ audioBase64?: string, audioUrl?: string }` | 8s |
| `POST /api/stt` | `FormData` (`file`: `recording.webm`, `languageCode`) | `{ transcript: string }` | 15s |
| `POST /api/chat` | `{ message, locale }` | `{ reply: string }` | 10s |

### Important Integration Notes for M
- **CORS**: Allow the deployed Vercel frontend origin + `http://localhost:5173`, headers `Content-Type`, `Authorization`, `Accept`, and methods `GET, POST, PUT, PATCH, DELETE, OPTIONS`.
- **Error shape**: Return JSON `{ message: "..." }` with proper HTTP status codes so `ApiError` displays clean messages in the UI.
- **TTS alignment with K**: Coordinate whether `/api/tts` accepts `{ text, languageCode }` returning `{ audioBase64 }` (what `voiceService.ts` already sends/reads) or update the adapter layer to normalize K's `{ text, lang }` / `{ audio }`.
- **Env var**: Once your server URL is live, share it so I can set `VITE_API_URL` in Vercel project settings.

### What I Will Do Next (v2 Frontend)
- Wire new `src/services/` modules for `/api/services`, `/api/schemes`, `/api/eligibility/check`, and `/api/applications` once you share the route contracts.
- Add token refresh / 401 auto-logout handling in `api.ts`.
- Run end-to-end integration QA against your staging URL across all 11 languages.
