# backend/

Node.js + TypeScript API server for The Royal Lush: rooms, swimming pool and banquet bookings, payments, notifications and the staff admin API.

**Status:** planned. The full design is in [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md) and the endpoint contract in [`../api/openapi.yaml`](../api/openapi.yaml). Build starts in Phase 2, after the WordPress audit (Phase 1) answers the open business questions.

## Stack

| | |
|---|---|
| Runtime | Node.js 22 LTS, TypeScript |
| HTTP | Fastify |
| Database | PostgreSQL 16 (Drizzle ORM + SQL migrations) |
| Jobs | pg-boss (hold expiry, notifications, payment reconciliation) |
| Payments | Razorpay (Orders, Checkout, Webhooks, Refunds) |
| Notifications | Email (Resend or SES), WhatsApp Cloud API, SMS (MSG91) |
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
│   │   ├── notifications/   templates + email / WhatsApp / SMS dispatch
│   │   ├── content/         pages, gallery, testimonials, FAQ
│   │   └── reports/         occupancy, revenue, tax
│   └── integrations/        razorpay/, email/, whatsapp/, sms/, storage/, captcha/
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
