# backend/

Node.js + TypeScript API server for The Royal Lush: rooms, swimming pool and banquet bookings, payments, notifications and the staff admin API.

**Status:** Phase 3 adds a staged room search, quote and hold flow to the Phase 2 catalogue and staff inventory portal. The staff room calendar shows holds, staff-confirmed stays, and blocks. Room confirmations queue guest emails for a separate worker. Pool passes, pool parties, and banquet/wedding events are built on the database and staff API (see below). Online payments (Razorpay) are scheduled for the final phase. The complete design is in [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md) and the endpoint contract is in [`../api/openapi.yaml`](../api/openapi.yaml).

## Local catalogue setup

1. Use Node.js 22.18+ and a disposable PostgreSQL database. Install the backend packages with `npm install` and review the generated lockfile before sharing or deploying this checkout.
2. Set `DATABASE_URL` in your local environment. Apply the initial migration once with `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/db/migrations/0001_catalogue.sql` using a migration role.
3. Load approved catalogue data separately and explicitly activate the room types to publish. For API runtime, use a database role with SELECT access limited to `room_types` and `room_type_images`. The rooms endpoints expose neither individual room units nor guest data.
4. Run `npm run check`, `npm test` and `npm start` from this directory. Check `GET http://127.0.0.1:4000/api/v1/rooms` and the corresponding slug endpoint.
5. Verify the migration and both routes against PostgreSQL. From `frontend/`, use `VITE_LIVE_ROOM_CATALOGUE=true npm run dev` to test the home room carousel, Rooms & Suites list, and room details against the local API through Vite's same-origin proxy. A failed API request displays an error instead of preview prices. Production requires a same-origin API reverse proxy ahead of the SPA rewrite before enabling the flag. When the flag is enabled, the room-detail page directs guests to resort support while the booking and enquiry APIs are pending.

## Local staff access

1. Apply `src/db/migrations/0002_staff_auth.sql` and `src/db/migrations/0003_staff_mfa.sql` after the catalogue migration in a disposable database. Keep the migration, staff provisioning, public catalogue, and staff runtime credentials separate. The staff runtime needs SELECT on `staff_users` and column-level UPDATE on `staff_users.mfa_last_step`, SELECT/INSERT/DELETE on `staff_sessions`, and SELECT on `room_units` and `room_types`. Limit writes on `staff_users` to `mfa_last_step` for the runtime role. Use a separate provisioning role to create accounts, enroll MFA, and revoke old sessions.
2. Create a test staff account from the `backend/` directory. Set `STAFF_PROVISION_DATABASE_URL` in your environment and, in zsh, use the hidden input prompt below. The password is passed over standard input. The script rejects duplicate accounts.
   ```zsh
   read -rs 'rl_staff_password?New staff password: '
   print
   print -r -- "$rl_staff_password" | node scripts/create-staff.ts staff@example.test "Test Staff" reception
   unset rl_staff_password
   ```
3. Set `STAFF_MFA_KEY` to a 32-byte random key encoded as hex. Store it separately from the database and use the same key for the API and enrollment script. Enroll the account into a new file in a private directory outside the repo. The file contains the authenticator provisioning URI, which must be handled like a password. For enrolled accounts, rerunning the script rotates the seed and revokes previous sessions. Import the URI into the staff member's authenticator and remove the file once they confirm enrollment.
   ```zsh
   node scripts/enroll-staff-mfa.ts staff@example.test /absolute/private/dir/staff-mfa.txt
   ```
4. Set `NODE_ENV=development`, `STAFF_ORIGIN=http://localhost:5174`, and `STAFF_DATABASE_URL` on the API, then start it on port 4000. Start the admin with `npm --prefix admin run dev -- --port 5174 --strictPort` from the repo root. Use the exact configured origin in your browser. For an explicitly separate sample-data preview, use `VITE_ADMIN_DEMO=true` when starting or building admin.
5. Verify sign-in with an authenticator code, refresh, expiry, logout and access denied for an Accounts user requesting physical room inventory. Catalogue access uses the public API. The staff portal reads its identity and inventory through the API, and the role in the database determines access.

Use `TEST_DATABASE_URL` pointing to a disposable PostgreSQL database to run the migration and API integration test with `npm test`. The test uses its own temporary schema and covers concurrent reuse of one OTP, role changes, and logout.

The staff slice uses encrypted TOTP seeds, database-enforced one-time code acceptance, salted scrypt hashes, opaque session cookies, digested session tokens at rest, four-hour session expiry, exact mutation-origin checks, and a per-process login throttle. Query responses under auth and admin use `Cache-Control: no-store`. In an HTTPS deployment put the staff UI and API behind the same origin; keep `trustProxy` off until trusted proxy settings are defined. Before enabling production staff use, verify the migrations and routes on PostgreSQL, validate operator-controlled MFA recovery, and schedule expiry cleanup for `staff_sessions`. Add a shared throttle for deployments that run multiple API instances.

## Staged room booking

1. Apply `src/db/migrations/0004_room_booking.sql`, `src/db/migrations/0005_staff_room_confirmation.sql`, and `src/db/migrations/0006_room_confirmation_email.sql` to the disposable database after the catalogue and staff migrations. Use test room units, guests and rates while verifying the flow. Configure `room_checkout_rules` with the verified total guest limit and stay limits, and publish an explicit `room_nightly_rates` row for each sellable date. Closed types and stays missing a nightly rate are excluded from search.
2. Set `ROOM_BOOKING_DATABASE_URL` to a separate staging runtime role. It needs SELECT on `room_types`, `room_units`, `room_checkout_rules`, and `room_nightly_rates`, SELECT/INSERT on `room_quotes` and `room_holds`, column-level UPDATE on `room_holds.confirmed_at` and `room_holds.confirmed_by`, SELECT/INSERT/UPDATE on `room_stay_nights`, and INSERT on `room_confirmation_emails`. Booking mutations require the exact `ROOM_BOOKING_ORIGIN` request origin. For local preview use `NODE_ENV=development` and the exact local frontend origin.
3. Start the public app with `VITE_LIVE_ROOM_CATALOGUE=true VITE_LIVE_ROOM_SEARCH=true npm run dev` from `frontend/`. The availability screen displays API results and quotes. The hold route is available for integration testing using a unique `Idempotency-Key` per booking request. Reuse that key if retrying the same request.
4. Run `npm test` with `TEST_DATABASE_URL` against a disposable database. The integration suite exercises one successful hold when two quotes compete for the same room, hold expiry, retry behavior, and renewed availability after expiry. Include time zone boundaries, changed rates, and interruptions when testing the browser flow.

This slice prices one room from its configured nightly rates. Confirm tax and deposit rules before adding a payment amount. Managers and reception can confirm an active hold from the staff calendar. This keeps the room reserved and records who confirmed it. The payment balance is unchanged. Razorpay checkout, payment webhooks, refunds, and reconciliation are scheduled for the final phase. To verify the staff calendar, run staff and booking routes against the same database. Give the staff role read access to the calendar columns in `room_stay_nights` and keep guest data in `room_holds` outside that role. The calendar includes active holds, confirmed stays, and block rows and excludes expired holds. Before enabling booking mutations publicly, verify PostgreSQL concurrency, add request throttling and bot protection, and define and schedule retention cleanup for expired room-night allocations, unconfirmed holds, and unused quotes, in dependency order. Preserve confirmed holds and their linked allocation and quote records. Future inventory writers must coordinate with the same per-room-type lock and room-night uniqueness constraint.

## Guest confirmation email worker

The confirmation transaction creates one outbox row per newly confirmed room stay. Earlier confirmations are left outside this queue. The worker claims a small batch, reschedules retryable failures, and records provider acceptance. A stable Resend idempotency key is used for retries, with a 12-hour ceiling from the first delivery attempt. The worker only sends reservation details and a booking reference.

Configure `BOOKING_EMAIL_DATABASE_URL` with a dedicated role that has SELECT/UPDATE on `room_confirmation_emails` and SELECT on `room_confirmation_email_payloads`. The worker role needs no direct access to `room_holds` or `room_quotes`. Configure a scoped `RESEND_API_KEY`, a verified `EMAIL_FROM` address, and optionally `EMAIL_REPLY_TO`. Run `npm run email:room-confirmations` from a scheduler. The command drains up to ten jobs and exits. Use only designated test recipients in staging. Monitor the outbox for `failed` rows. The recorded `sent` state tracks provider acceptance. Inbox delivery requires a separate status integration.

## Pool, events and staff operations

Apply `src/db/migrations/0007_pool.sql`, `0008_events.sql` and `0009_ops_audit_payments.sql` after the staff migrations, using the migration role.

Set `OPS_DATABASE_URL` to a runtime role with:
- SELECT on `pool_products`, `pool_slots`, `pool_reservations`, `event_venues`, `event_packages`, `events`, `staff_users`
- SELECT, INSERT, UPDATE on `pool_reservations` and `events`
- SELECT, INSERT on `pool_slot_days` and `event_venue_days` (the per-day locks)
- INSERT on `ops_payments` and `staff_audit_log` (the audit log is append-only: no UPDATE or DELETE)

Capacity is enforced inside each write: a row lock per slot per day (`pool_slot_days`) and per venue per day (`event_venue_days`) means two staff members can never sell the last place or double-book a venue. A pool party takes the whole slot; a venue can't be booked by two tentative or confirmed events on the same day. Enquiries don't hold a venue.

Routes (all staff-only; changes need the exact `STAFF_ORIGIN`):
- `GET /api/v1/admin/pool/products`, `/pool/slots`, `GET /api/v1/admin/pool?from&days` (capacity grid)
- `POST /api/v1/admin/pool/reservations`, `PATCH /api/v1/admin/pool/reservations/{ref}`, `POST .../{ref}/payments`
- `GET /api/v1/admin/events/venues`, `/events/packages`, `GET /api/v1/admin/events?from&to&status&venue`
- `POST /api/v1/admin/events`, `PATCH /api/v1/admin/events/{ref}`, `POST .../{ref}/payments`

Permissions follow `admin/src/auth/roles.jsx`. Reception may sell passes and enquire about events; only managers hold venues and change events; reception, accounts and owner record payments. Still to do: guest records (contacts are stored on each booking for now), room-inventory links for event room blocks (recorded as a count only), and the admin screens calling these routes instead of sample data.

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
