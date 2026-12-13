# The Royal Lush — Backend Architecture & API Integration Plan

**Status:** Plan (nothing in `backend/` is built yet).
**Inputs:** `The_Royal_Lush_Booking_Backend_Analysis.md` (12 Dec 2026 review of theroyallush.com) and the rebuilt React site in `frontend/`.
**Rule of this document:** anything marked **[verify]** comes from the public website, not from the WordPress admin, and must be confirmed in Phase 1 before it becomes a business rule in code.

---

## 1. Goals

1. Replace the WordPress + MotoPress Hotel Booking + WooCommerce booking stack with one backend owned by the resort.
2. Serve the existing React site (`frontend/`) through a versioned, documented HTTP API (`api/`).
3. Never double-book a room, overrun pool capacity, or clash two events on the same venue.
4. Take payments safely (deposits, balances, refunds) with a full audit trail.
5. Give staff one admin area for bookings, rates, inventory, pool, events and website content.

## 2. Repository layout

The repository is a monorepo with one folder per concern. Each folder has its own `package.json`, tooling and README; nothing reaches into another folder's source.

```text
royal-lush-website/
├── frontend/          React 19 + Vite + Tailwind site (deployed to Vercel today)
├── backend/           Node.js + TypeScript API server, workers, database migrations (planned)
├── api/               OpenAPI 3.1 contract — the single source of truth for every endpoint
│   ├── openapi.yaml
│   └── README.md      how to lint the contract and generate the typed client
├── docs/              Architecture, decisions (ADRs), runbooks
│   └── ARCHITECTURE.md
├── vercel.json        Builds and serves frontend/ only
└── README.md
```

How they connect:

```text
 frontend/  ──uses──▶  typed client generated from api/openapi.yaml  ──HTTP──▶  backend/
 backend/   ──implements & is tested against──▶  api/openapi.yaml
```

The contract is written first; the backend must satisfy it (contract tests in CI) and the frontend consumes a client generated from it, so the two sides can't drift.

## 3. Technology choices

| Concern | Choice | Why |
|---|---|---|
| Language | TypeScript (Node.js 22 LTS) | Same language as the frontend; shared types from the contract |
| HTTP framework | **Fastify** | Fast, schema-first (JSON Schema validation fits OpenAPI), small surface. NestJS is the alternative if the team prefers heavy structure |
| Database | **PostgreSQL 16** | Transactions, date-range types and exclusion constraints make double booking impossible at the database level |
| ORM / queries | Drizzle ORM + SQL migrations | Typed queries, readable SQL, migrations checked into `backend/db/migrations` |
| Background jobs | pg-boss (jobs stored in PostgreSQL) | Hold expiry, notifications, reconciliation without adding Redis on day one |
| Validation | Generated from the OpenAPI schemas | One definition for request/response shapes |
| Auth | Email + password for staff with TOTP 2FA; HTTP-only session cookies | Staff-only admin; guests book without accounts (booking reference + email link) |
| Hosting | Frontend on Vercel (as now); API + workers on a container host (Render / Railway / Fly.io) in an India region; managed PostgreSQL with point-in-time recovery | Low ops, close to guests |
| Files | S3-compatible object storage (e.g. Cloudflare R2) behind a CDN | Room galleries, invoices |
| Observability | Structured JSON logs, Sentry for errors, uptime check on `/health` | Know about failed payments and webhooks immediately |

## 4. Domains and modules

One backend, three booking domains on shared foundations (as recommended in the analysis):

```text
                    ┌──────────────── Shared ────────────────┐
                    │ Auth & roles · Customers · Payments     │
                    │ Notifications · Content · Reports       │
                    │ Audit log · Settings (taxes, policies)  │
                    └─────────────────────────────────────────┘
        ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────────┐
        │  Rooms (stays)  │  │  Pool (day use)  │  │  Events (banquets)  │
        │ types, units,   │  │ day passes,      │  │ enquiries, quotes,  │
        │ rates, seasons, │  │ party packages,  │  │ packages, venue &   │
        │ rules, holds,   │  │ daily capacity / │  │ resource allocation │
        │ bookings        │  │ sessions         │  │ (rooms, pool, hall) │
        └─────────────────┘  └──────────────────┘  └─────────────────────┘
```

`backend/src/` mirrors this:

```text
backend/src/
├── app.ts                 Fastify instance, plugins, error handler
├── server.ts              process entry (HTTP)
├── worker.ts              process entry (background jobs)
├── config/                env parsing (zod), feature flags
├── db/                    Drizzle schema, migrations, seed
├── shared/                money, dates (Asia/Kolkata), ids, errors, idempotency, audit
├── modules/
│   ├── auth/              staff login, sessions, 2FA, RBAC
│   ├── customers/
│   ├── rooms/             room types, units, amenities (catalogue)
│   ├── rates/             rate plans, seasons, booking rules, blocked dates
│   ├── availability/      search + hold engine (rooms)
│   ├── bookings/          lifecycle, edits, cancellations, manual bookings
│   ├── pool/              passes, party packages, capacity
│   ├── events/            enquiries, quotes, packages, event bookings, resources
│   ├── payments/          Razorpay orders, webhooks, refunds, invoices
│   ├── notifications/     email templates + sending (email is the only channel in v1)
│   ├── content/           pages, gallery, testimonials, FAQ, SEO
│   └── reports/           occupancy, revenue, tax
└── integrations/          thin clients for every third-party API (see §8)
```

Each module owns its routes, service logic, database access and tests. Modules talk to each other through service functions, never by querying another module's tables directly.

## 5. Data model

Money is stored as integer **paise**. Stay dates are PostgreSQL `date` values in the property's timezone (Asia/Kolkata); timestamps are `timestamptz`.

### 5.1 Rooms

```text
room_types        id, slug, name, description, max_adults, max_children, base_occupancy,
                  bed_type, size_sqm, sort_order, is_active
room_units        id, room_type_id, code ("D-101"), floor, status (active|maintenance|retired)
amenities         id, name, icon ;  room_type_amenities (room_type_id, amenity_id)
room_type_images  id, room_type_id, url, alt, sort_order

seasons           id, name, starts_on, ends_on, priority
rate_plans        id, room_type_id, name ("Standard", "Breakfast included"), is_refundable,
                  cancellation_policy_id
rate_prices       id, rate_plan_id, season_id NULL, price_per_night, extra_adult, extra_child,
                  min_nights, weekday_mask
booking_rules     id, scope (all|room_type), room_type_id NULL, min_nights, max_nights,
                  min_advance_days, max_advance_days, closed_to_arrival_days, closed_to_departure_days
blocked_dates     id, room_unit_id NULL, room_type_id NULL, starts_on, ends_on, reason
```

### 5.2 Bookings (shared lifecycle for all domains)

```text
customers               id, name, email, phone (E.164), country, marketing_opt_in, created_at
bookings                id, reference ("RL-7K3Q9X"), domain (room|pool|event), customer_id,
                        status, currency, subtotal, tax_total, discount_total, grand_total,
                        amount_paid, source (website|admin|phone|ota), notes, created_by,
                        hold_expires_at, created_at, updated_at
booking_status_history  booking_id, from_status, to_status, reason, actor, at
booking_room_items      id, booking_id, room_type_id, room_unit_id, stay daterange,
                        adults, children, rate_plan_id, nightly_breakdown jsonb, line_total
booking_pool_items      id, booking_id, pool_product_id, visit_on, session_id NULL, adults, children, line_total
booking_event_items     id, booking_id, event_package_id, event daterange, guests, line_total
taxes_applied           booking_id, tax_rule_id, base, rate_bps, amount
idempotency_keys        key, scope, request_hash, response, created_at
audit_logs              actor, action, entity, entity_id, before jsonb, after jsonb, at
```

**Double-booking protection (rooms).** Room allocation is enforced by PostgreSQL itself, so two simultaneous requests can never both succeed:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE booking_room_items
  ADD CONSTRAINT no_overlapping_stays
  EXCLUDE USING gist (room_unit_id WITH =, stay WITH &&)
  WHERE (is_active);   -- is_active = booking not cancelled/expired
```

`stay` is a half-open `daterange[check_in, check_out)`, so a check-out and the next check-in on the same day don't conflict. Blocked dates use the same exclusion idea.

### 5.3 Pool

```text
pool_products    id, kind (day_pass|party), name, adult_price, child_price, flat_price,
                 child_max_age (10 [verify]), includes jsonb
pool_capacity    visit_on, session_id NULL, capacity (default 50 [verify]), reserved
pool_sessions    id, name, starts_at, ends_at   -- only if passes are sold per time slot [verify]
```

Capacity is decremented inside the booking transaction with `UPDATE pool_capacity SET reserved = reserved + :n WHERE … AND reserved + :n <= capacity`; zero rows updated means sold out. A pool party reserves the whole pool for its day (capacity locked).

### 5.4 Events (banquets & weddings)

```text
event_packages        id, name, price_per_day, multi_day_price_per_day, min_days, max_days,
                      deposit_percent (25 [verify]), inclusions jsonb
event_resources       id, kind (banquet_hall|lawn|pool|room_block), name, quantity
event_package_resources  event_package_id, resource_id, quantity   -- e.g. 15 rooms [verify]
event_enquiries       id, customer_id, package_id NULL, preferred_dates daterange, guests,
                      message, status (new|contacted|quoted|won|lost)
event_quotes          id, enquiry_id, lines jsonb, total, valid_until, status
resource_allocations  id, booking_id, resource_id, daterange, quantity
```

A confirmed wedding books its hall/lawn **and** blocks the included rooms (it creates real `booking_room_items` against room units) and locks pool capacity, all in one transaction, so a guest can't book a room the wedding has already taken.

## 6. Booking lifecycle

```text
          create hold                         payment captured (webhook)
 (search) ──────────▶  HOLD  ─────────────────────────────────────────▶  CONFIRMED
                        │  hold_expires_at (15 min) passes                │   │
                        ▼                                                 │   ▼
                     EXPIRED                                   check-in  │  CANCELLED ──▶ refund per policy
                                                                          ▼
                                                                     CHECKED_IN ──▶ CHECKED_OUT / NO_SHOW
Events add:  ENQUIRY ──▶ QUOTED ──▶ HOLD (deposit due) ──▶ CONFIRMED (deposit paid) ──▶ BALANCE_PAID
```

- **Holds** reserve inventory for 15 minutes while the guest pays; a worker job expires unpaid holds and frees the room/pool capacity.
- Whether website bookings confirm automatically on payment or need staff approval is an open question (§11) — the state machine supports both (`PENDING_APPROVAL` between payment and confirmation).
- Every transition writes `booking_status_history` and `audit_logs`.

### Room booking flow (sequence)

```text
Guest (React)            API                          PostgreSQL            Razorpay
   │ GET /availability ───▶ search free units per type ───▶ │
   │ ◀── room types + nightly prices ───────────────────────┤
   │ POST /quotes ─────────▶ price from rate_prices, rules, taxes (server-side only)
   │ POST /bookings (Idempotency-Key) ─▶ BEGIN; insert hold + room items (exclusion
   │                                     constraint guards overlap); COMMIT
   │ POST /payments/orders ─▶ create Razorpay order for amount due ───────────────▶ │
   │ ◀── order_id, key_id ──────────────────────────────────────────────────────────┤
   │ Razorpay Checkout (in browser) ────────────────────────────────────────────────▶ │
   │                           ◀── webhook payment.captured (HMAC-signed) ─────────── │
   │                          verify signature → mark paid → CONFIRMED → notify guest
   │ GET /bookings/{ref} ──▶ status CONFIRMED
```

The browser's "payment succeeded" callback is only a UI hint; the **webhook** is what confirms a booking.

## 7. Pricing rules engine

`POST /quotes` is the only place prices are calculated; the frontend displays what it returns and the booking endpoint recalculates before saving.

1. For each night, pick the highest-priority season covering that date, else the base price.
2. Apply occupancy extras (extra adult / child above base occupancy).
3. Apply length-of-stay rules and coupons (if WooCommerce coupons are in use [verify]).
4. Apply taxes from `tax_rules` (configurable by category and price slab — rates to be confirmed with the resort's accountant; do not hard-code GST percentages).
5. Return a line-by-line breakdown plus deposit due now vs. balance later.

Advertised prices to seed and then verify against the admin: Dormitory ₹1,200, Deluxe ₹3,500, Suite ₹4,500 per night; Daily swim ₹500 adult / ₹400 child; Pool party ₹25,000; Wedding package ₹3,50,000 per day (₹3,00,000/day for 2–3 days, 25% advance) **[verify all]**.

## 8. Third-party API integrations

All integrations live in `backend/src/integrations/<name>/` behind a small interface so they can be swapped or mocked in tests. Secrets come from environment variables only (see `backend/.env.example`).

| Integration | Used for | Notes |
|---|---|---|
| **Razorpay** (Orders, Checkout, Refunds, Webhooks) | Online payments in INR: UPI, cards, net banking, wallets; deposits and balances; refunds | Create an order server-side for the exact amount due; verify the webhook `X-Razorpay-Signature` (HMAC-SHA256 of the raw body with the webhook secret) before trusting any event; store every event id to make webhook handling idempotent; nightly reconciliation job compares Razorpay settlements with `payments`. Stripe is the fallback if international cards matter more |
| **Email** — Resend or Amazon SES | The **only** guest and staff notification channel in v1: booking holds and confirmations, payment receipts, day-before arrival reminders, cancellations and refunds, event enquiry acknowledgements and quotes, contact-form replies, staff alerts (new booking, failed payment, new enquiry) | SPF/DKIM/DMARC on the resort domain; templates in `notifications/templates`; sending happens in a background job with retries so a slow email provider never blocks a booking |
| **Google Maps** | Map on Contact page, directions link | Frontend-only embed; no key needed for a simple embed |
| **Google reCAPTCHA v3 / Cloudflare Turnstile** | Protect enquiry, contact and booking forms from bots | Token verified server-side |
| **Object storage** (R2 / S3) | Room and gallery images, PDF invoices | Signed upload URLs from the admin |
| **Analytics** — GA4 / Plausible | Funnel: search → quote → payment → confirmed | Consent banner if GA4 is used |
| **Channel manager / OTAs** (later) | Sync availability with Booking.com, MakeMyTrip, etc. | Out of scope for v1; the availability engine is designed so a channel manager can be added via iCal or its API |

**Not in scope:** WhatsApp and SMS messaging are deliberately left out — the resort has decided on email-only communication for now. Guests still give a phone number (for reception to call them), but nothing is sent to it. Because all sending goes through the `notifications` module, a WhatsApp or SMS channel can be added later without touching booking logic.

## 9. API design (summary — full contract in `api/openapi.yaml`)

- Base path `/api/v1`, JSON, ISO-8601 dates, money as integer paise plus a formatted string.
- Errors use RFC 9457 problem details (`type`, `title`, `status`, `detail`, `errors[]`).
- `Idempotency-Key` header required on every `POST` that creates bookings, payments or refunds.
- Public endpoints are rate-limited; admin endpoints require a staff session with a role permission.
- Lists are cursor-paginated (`?cursor=&limit=`).

| Area | Public endpoints | Admin endpoints |
|---|---|---|
| Catalogue | `GET /rooms`, `GET /rooms/{slug}`, `GET /pool/products`, `GET /events/packages`, `GET /content/{page}` | CRUD room types, units, images, amenities, content |
| Search & price | `GET /availability`, `POST /quotes`, `GET /pool/availability` | Rates, seasons, booking rules, blocked dates |
| Bookings | `POST /bookings`, `GET /bookings/{reference}` (+ email token), `POST /bookings/{reference}/cancel` | List/filter, calendar, manual booking, edit, check-in/out, notes |
| Payments | `POST /payments/orders`, `POST /payments/webhook` | Payment history, record cash/UPI payment, refunds |
| Events | `POST /events/enquiries` | Enquiry pipeline, quotes, event calendar |
| Contact | `POST /contact` | Inbox |
| Staff | — | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, staff & roles, reports |

## 10. Security & reliability checklist

- Server-side revalidation of every price and availability; never trust totals from the browser.
- Database-level overlap protection (§5.2) plus transactions for every booking write.
- Idempotent booking/payment creation and webhook processing.
- Webhook signature verification; webhook endpoint excluded from CSRF but accepts only signed payloads.
- Roles: `owner`, `manager`, `reception`, `accounts`, `content_editor`; permission checks in a Fastify hook; all admin actions audited.
- PII: guest data encrypted at rest (managed DB), access logged, retention policy agreed with the resort; no card data ever touches our servers (Razorpay Checkout handles it).
- CORS limited to the site's domains; secure, HTTP-only, SameSite cookies for staff.
- Backups with point-in-time recovery; restore drill before launch.
- Timezone: all business dates in Asia/Kolkata; tests cover midnight and month boundaries.

## 11. Open questions for the resort (blockers for Phase 2+)

These come straight from the analysis and decide real code paths:

1. Are website room bookings confirmed automatically after payment, or approved by staff?
2. Which payment gateway is live today, and is WooCommerce part of room checkout?
3. How many physical rooms exist per type (Dormitory, Deluxe, Suite)?
4. Are rates fixed, seasonal, occupancy-based or manually overridden?
5. Pool passes: per day, per time slot, or both? Does the 50-person capacity include staying guests?
6. Does a wedding package block 15 rooms + hall + lawn + pool together?
7. Are weddings paid online (25% advance) or handled by quotation and bank transfer?
8. Exact deposit, cancellation, rescheduling, refund and tax rules.
9. Which historical and future reservations must be migrated?
10. Who may override prices/availability, and must overrides be approved?
11. Which emails does the resort send today (confirmations, reminders, invoices), and from which address?

## 12. Phased delivery

| Phase | Scope | Exit criteria |
|---|---|---|
| **1. WordPress audit** | Export accommodation types, units, rates, seasons, rules, services, taxes, payment settings and future bookings from the WordPress admin; answer §11 | Signed-off business rules document; sample data exported |
| **2. Foundations** | `backend/` scaffold, DB + migrations, auth & roles, catalogue (rooms, amenities, images), contract tests, CI, staging deploy | Frontend reads rooms from the API on staging |
| **3. Room bookings** | Availability, quotes, holds, booking lifecycle, confirmation emails, staff calendar | A room hold appears in the staff calendar and concurrent holds cannot reserve the same room night |
| **4. Pool & events** | Pool passes and capacity, pool parties, event enquiries, quotes, deposits, resource locking | Wedding booking blocks its rooms; pool sells out correctly |
| **5. Admin & content** | Rates/seasons UI, manual bookings, customers, content CMS, reports | Staff can run a day without WordPress |
| **6. Razorpay, migration & launch** | Integrate and verify Razorpay, import future reservations, compare prices and availability with WordPress, then cut over with a rollback plan | Zero lost reservations; reconciliation clean for 7 days |

## 13. How the frontend connects

- `frontend/src/lib/api.ts` (to add in Phase 2): the client generated from `api/openapi.yaml`, base URL from `VITE_API_BASE_URL`.
- Forms that are client-only today become API calls: Hero "Check Availability" → `GET /availability`; room page reservation form → `POST /quotes` + `POST /bookings`; banquet availability form → `POST /events/enquiries`; contact form → `POST /contact`.
- Keep the existing validation and accessible error messages; map API `errors[]` to the same field-level errors.
