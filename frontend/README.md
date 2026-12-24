# CivicStep Frontend

This folder contains the frontend workspace for CivicStep.

- **Live UI Prototype:** https://civicstep-prototype.vercel.app

> [!NOTE]
> Only edit files inside `frontend/` (and `prototype/` for reference UI) on the `frontend` branch so we don't cause merge conflicts with `backend/` or `sarvam-ai/`.

## Folder Structure

```text
frontend/
├── public/                 # Static icons, images, manifest, fonts
├── src/
│   ├── assets/             # Bundled images, SVGs, media
│   ├── components/
│   │   ├── ui/             # Reusable buttons, cards, badges, modals
│   │   ├── layout/         # Shell, header, nav, footer
│   │   └── features/       # Feature-specific screens & widgets
│   ├── pages/              # Top-level route/view components
│   ├── hooks/              # Custom React hooks (e.g. useVoice, useApi)
│   ├── services/           # API client helpers calling M's server endpoints
│   ├── context/            # React context / global app state
│   ├── types/              # Shared TypeScript interfaces/types
│   ├── data/               # Mock JSON data, translations, static lists
│   ├── utils/              # Pure helper functions (formatting, storage)
│   └── styles/             # Global CSS & design tokens
├── .env.example            # Template for frontend env vars (copy to .env.local)
└── README.md               # This guide
```

## Daily Frontend Workflow

1. **Pull latest changes** from GitHub (`git checkout frontend && git pull origin main`).
2. **Build one small UI piece** inside `frontend/src/`.
3. **Use mock JSON** in `src/data/` until M's server endpoints are ready, then call them from `src/services/`.
4. **Test locally** in your browser (desktop + mobile viewport).
5. **Commit & push** to the `frontend` branch, then open a Pull Request into `main`.

## Team Responsibilities

- **Frontend (You)** — `frontend/` (UI, forms, layout, loading/error states, calling APIs via `fetch`)
- **Server Handler (M)** — API routes / request handling & connecting frontend to backend
- **Backend (K)** — `backend/` & `sarvam-ai/` (database, eligibility logic, AI/voice services)

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your local server URL:

```bash
cp .env.example .env.local
```

Never commit `.env.local` or any API keys to GitHub.
