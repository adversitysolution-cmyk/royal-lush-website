# backend/

Node.js + TypeScript API server for The Royal Lush: rooms, swimming pool and banquet bookings, payments, notifications and the staff admin API.

**Status:** Phase 2 catalogue slice. This checkout includes the initial catalogue migration and loopback-only public room routes. Staff sessions, booking and payment routes, most frontend API wiring, and deployment are pending. All public room views can use the catalogue API in local development. The complete design is in [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md) and the endpoint contract is in [`../api/openapi.yaml`](../api/openapi.yaml).

## Local catalogue setup

1. Use Node.js 22.18+ and a disposable PostgreSQL database. Install the backend packages with `npm install` and review the generated lockfile before sharing or deploying this checkout.
2. Set `DATABASE_URL` in your local environment. Apply the initial migration once with `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/db/migrations/0001_catalogue.sql` using a migration role.
3. Load approved catalogue data separately and explicitly activate the room types to publish. For API runtime, use a database role with SELECT access limited to `room_types` and `room_type_images`. The rooms endpoints expose neither individual room units nor guest data.
4. Run `npm run check`, `npm test` and `npm start` from this directory. Check `GET http://127.0.0.1:4000/api/v1/rooms` and the corresponding slug endpoint.
5. Verify the migration and both routes against PostgreSQL. From `frontend/`, use `VITE_LIVE_ROOM_CATALOGUE=true npm run dev` to test the home room carousel, Rooms & Suites list, and room details against the local API through Vite's same-origin proxy. A failed API request displays an error instead of preview prices. Production requires a same-origin API reverse proxy ahead of the SPA rewrite before enabling the flag. When the flag is enabled, the room-detail page directs guests to resort support while the booking and enquiry APIs are pending.

## Stack

| | |
|---|---|
| Runtime | Node.js 22 LTS, TypeScript |
| HTTP | Fastify |
| Database | PostgreSQL 16 (Drizzle ORM + SQL migrations) |
| Jobs | pg-boss (hold expiry, notifications, payment reconciliation) |
| Payments | Razorpay (Orders, Checkout, Webhooks, Refunds) |
| Notifications | Email only (Resend or SES) — no WhatsApp or SMS in v1 |
| Tests | Vitest, Testcontainers (real PostgreSQL), contract tests against `api/openapi.yaml` |

## Planned layout

```text
backend/
├── src/
│   ├── app.ts               Fastify instance, plugins, error handler (RFC 9457)
│   ├── server.ts            HTTP entry point
│   ├── worker.ts            background-job entry point
│   ├── config/              environment parsing and validation
│   ├── db/
│   │   ├── schema/          Drizzle table definitions
│   │   ├── migrations/      SQL migrations (incl. no_overlapping_stays exclusion constraint)
│   │   └── seed/            room types, products and prices from the WordPress export
│   ├── shared/              money (paise), dates (Asia/Kolkata), ids, idempotency, audit, errors
│   ├── modules/
│   │   ├── auth/            staff sessions, 2FA, roles & permissions
│   │   ├── customers/
│   │   ├── rooms/           room types, units, amenities, images
│   │   ├── rates/           rate plans, seasons, booking rules, blocked dates
│   │   ├── availability/    search, quotes, holds
│   │   ├── bookings/        lifecycle, cancellations, manual bookings
│   │   ├── pool/            day passes, parties, capacity
│   │   ├── events/          enquiries, quotes, packages, resource allocation
│   │   ├── payments/        Razorpay orders, webhook, refunds, invoices
│   │   ├── notifications/   email templates + sending job
│   │   ├── content/         pages, gallery, testimonials, FAQ
│   │   └── reports/         occupancy, revenue, tax
│   └── integrations/        razorpay/, email/, storage/, captcha/
├── test/
│   ├── contract/            responses validated against api/openapi.yaml
│   ├── integration/         booking + payment flows on a real database
│   └── concurrency/         parallel booking attempts must never double-book
├── .env.example
├── package.json
└── tsconfig.json
```

Each module owns `routes.ts`, `service.ts`, `repository.ts` and its tests. Modules call each other's services, never each other's tables.

## Environment

Copy `.env.example` to `.env` for local development. Never commit `.env`; production secrets live in the hosting provider's secret store.
