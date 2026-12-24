# CivicStep Frontend (v1)

The production-ready frontend workspace for **CivicStep**.

- **Live v1 App:** https://civicstep-v1.vercel.app
- **Live UI Prototype (reference):** https://civicstep-prototype.vercel.app
- **v1 Brief & Team Handoff (K & M):** [BRIEF_v1.md](./BRIEF_v1.md)

> [!NOTE]
> Only edit files inside `frontend/` (and `prototype/` for reference UI) on the `frontend` branch so we don't cause merge conflicts with `backend/` or `sarvam-ai/`.

## What's Included in v1

- **13 lazy-loaded screens** across 3 auth routes (`/login`, `/signup`, `/forgot-password`) and 10 protected app routes (`/`, `/services`, `/schemes`, `/voice`, `/docscan`, `/office-ready`, `/form-helper`, `/copilot`, `/tracker`, `/insights`).
- **11 Indian languages** compatible with Sarvam AI (`en-IN`, `hi-IN`, `bn-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `mr-IN`, `od-IN`, `pa-IN`, `ta-IN`, `te-IN`).
- **Local-only DocScan** — document pre-checks run entirely in the browser (zero files uploaded).
- **Graceful fallbacks** — local dev auth, Web Speech API TTS/STT, and local CoPilot answers when `VITE_API_URL` is unset or unreachable.
- **Vercel SPA routing** via `vercel.json` rewrites.

## Folder Structure

```text
frontend/
├── public/                 # Static assets (logo, icons)
├── src/
│   ├── components/
│   │   ├── ui/             # Reusable buttons, cards, badges, modals, inputs
│   │   ├── layout/         # AppShell, Sidebar, Topbar, MobileDrawer, ProtectedRoute
│   │   └── features/       # ActionCardsGrid, AuthBrandPanel, HeroResumeCard
│   ├── pages/              # 13 lazy-loaded route screens
│   ├── services/           # api.ts, authService.ts, voiceService.ts
│   ├── context/            # AppContext, AuthContext
│   ├── types/              # Shared TypeScript interfaces (civic.ts)
│   ├── data/               # 11-language locales, translations & mockCivicData.ts
│   └── styles/             # Tailwind v4 globals & design tokens
├── BRIEF_v1.md             # v1 brief + separate notes for Backend (K) & Server (M)
├── vercel.json             # SPA rewrite rules for Vercel
├── .vercelignore           # Excludes templates/ and node_modules/
├── .env.example            # Template for frontend env vars (copy to .env.local)
└── README.md               # This guide
```

## Local Development

```bash
cp .env.example .env.local   # Set VITE_API_URL once M's server is live
npm install
npm run dev                  # http://localhost:5173
npm run typecheck            # TypeScript check
npm run build                # Production build to dist/
```

Never commit `.env.local` or any API keys to GitHub.

## Team Responsibilities

- **Frontend (v1 Live)** — `frontend/` (UI, 11-lang i18n, local DocScan, API client & fallbacks)
- **Server Handler (M)** — API routes (`/api/auth/*`, `/api/tts`, `/api/stt`, `/api/chat`), CORS & connecting frontend to backend
- **Backend (K)** — `backend/` & `sarvam-ai/` (database, eligibility engine, Sarvam AI voice/chat services)
