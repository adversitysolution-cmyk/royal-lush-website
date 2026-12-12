# The Royal Lush — website & booking platform

Monorepo for theroyallush.com: the public website, the booking backend and the API contract between them.

| Folder | What it is | Status |
|---|---|---|
| [`frontend/`](frontend/) | React 19 + Vite + Tailwind website | Live on Vercel |
| [`backend/`](backend/) | Node.js + TypeScript API (rooms, pool, banquets, payments, admin) | Planned |
| [`api/`](api/) | OpenAPI 3.1 contract shared by frontend and backend | Draft v0.1 |
| [`docs/`](docs/) | Architecture plan and decisions | [`ARCHITECTURE.md`](docs/ARCHITECTURE.md) |

## Frontend

```bash
cd frontend
npm install
npm run dev
```

Vercel builds `frontend/` using the root [`vercel.json`](vercel.json); every push to `main` deploys to production.

## Backend

Not built yet. Start with [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — section 11 lists the business questions that must be answered from the WordPress admin before Phase 2.
