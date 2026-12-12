# api/

The HTTP contract between `frontend/` and `backend/`, written as OpenAPI 3.1 in [`openapi.yaml`](openapi.yaml). It is the single source of truth: change the contract first, then the backend and the frontend.

## What's in it

| Area | Endpoints |
|---|---|
| Catalogue | `GET /rooms`, `GET /rooms/{slug}`, `GET /pool/products`, `GET /events/packages` |
| Search & price | `GET /availability`, `POST /quotes`, `GET /pool/availability` |
| Bookings | `POST /bookings`, `GET /bookings/{reference}`, `POST /bookings/{reference}/cancel` |
| Payments | `POST /payments/orders`, `POST /payments/webhook` (Razorpay) |
| Events & contact | `POST /events/enquiries`, `POST /contact` |
| Staff | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Admin | `GET/POST /admin/bookings`, `GET /admin/calendar`, `POST /admin/blocked-dates` |

Conventions (money in paise, property-local dates, RFC 9457 errors, `Idempotency-Key` on creating POSTs) are described at the top of the file and in [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md#9-api-design-summary--full-contract-in-apiopenapiyaml).

## Planned tooling (Phase 2)

- **Lint** the contract in CI with Redocly CLI.
- **Generate** a typed client for `frontend/` (e.g. `openapi-typescript` + `openapi-fetch`) into `frontend/src/lib/api/`.
- **Contract tests** in `backend/test/contract/` validate every real response against these schemas.
- **Mock server** (e.g. Prism) so frontend work can start before the backend is ready.
