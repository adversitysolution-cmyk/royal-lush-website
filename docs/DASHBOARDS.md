# The Royal Lush — Staff Dashboards (admin/) Specification

**Source:** the owner's "Dashboard & Admin Panel Plan" and the seven forest-green mockups (Overview, Booking Calendar, Room Operations, Rates & Inventory, Pool, Events & Weddings, owner Dashboard).
**App:** `admin/` — a separate React app (Vite + React 19 + Tailwind v4), deployed separately from the public site.
**Data:** until `backend/` exists the app runs on an in-memory **sample-data API** (`admin/src/api/mock/`) that has the same shape as `api/openapi.yaml`. Swapping to the real backend means changing one adapter, not the screens.

## 1. Design language (from the mockups)

- **Shell:** dark forest-green sidebar (`#123b2a` → `#0b2a1d`) with the gold Royal Lush logo at the top and a resort photo fading in at the bottom; cream page background (`#f7f3ee`); white cards with 16–20px radius and hairline borders; serif page titles (Marcellus) over a one-line subtitle; Jost for UI text.
- **Header row:** page title + subtitle on the left; date-range picker, search, notifications bell and the signed-in user (avatar initials, role) on the right.
- **Stat tiles:** icon in a tinted square, large number, label, optional delta (▲ +6% vs last week).
- **Status colours** (shared across calendar bars, chips and legends):

| Status | Colour |
|---|---|
| Confirmed / Reserved | blue `#dbe8fb` / `#2f63b8` |
| Checked-in / Occupied | green `#dcefdc` / `#2f7d3b` (calendar) · red-tint chip `#fbe3e1` / `#b3261e` (room board "Occupied") |
| Checked-out | grey `#ececec` / `#6b6b6b` |
| Tentative / Hold / Pending | amber `#fcefd2` / `#a26300` |
| Cancelled | rose `#f8dede` / `#a83a3a` |
| Blocked / Maintenance | hatched grey `#efefef` / `#5a5a5a` |
| Cleaning | amber `#fdebd3` / `#a35a00` |
| Available | green `#dff3e4` / `#1f7a3d` |
| Enquiry | lavender `#ece6fb` / `#6a4fb3` |

- **Detail drawer:** wide right-hand drawer (photo header, status chip, tabs, key facts, primary + secondary actions) — used by bookings, rooms, pool reservations and events.
- **Tables / grids:** sticky first column and header, zebra-free, light row dividers.

## 2. Roles

Four role experiences on one app (`owner`, `manager`, `reception`, `accounts`; `housekeeping` is a reception-like role limited to Room Operations). Navigation and actions follow the permission matrix in the plan; the **backend enforces** permissions — hiding in React is only for convenience. In the sample-data build a **role switcher** in the user menu shows each role's view.

| Module | Owner | Manager | Reception | Accounts |
|---|---|---|---|---|
| Dashboard | Full (executive) | Operations | Front desk | Finance |
| Reservations | View | Manage | Manage | View |
| Room allocation | View | Manage | Manage | — |
| Housekeeping | View | Manage | View/update | — |
| Rates & packages | Approve | Manage | View | View |
| Pool | View | Manage | Book passes | Payments |
| Weddings & events | View | Manage | Enquiries | Payments |
| Guests | View | Manage | Manage | Limited |
| Payments & refunds | Full | Limited | Collect | Manage |
| Reports | Full | Operations | Limited | Finance |
| Staff & permissions | Full | Limited | — | — |
| CMS | Optional | Manage | — | — |

Refunds, price overrides and financial exports need explicit permission and write an audit entry.

## 3. Navigation

```text
Dashboard
Bookings ▸ Booking Calendar · Reservations · New Booking · Check-in / Check-out
Room Operations
Rates & Inventory
Pool & Day Passes
Events & Weddings
Payments & Accounts
Guests
Reports            (phase 2 of the admin)
Settings           (phase 2 of the admin)
```

## 4. Screens — release 1 (plan screens 1–12)

| # | Route | Screen | Users | Contents (from plan + mockups) | Actions |
|---|---|---|---|---|---|
| 1 | `/` | **Dashboard** (role-specific) | All | **Owner/Manager:** total rooms, occupancy ring, arrivals, departures, today's revenue; occupancy trend (7/30 days); this-week occupancy heatmap; room availability by type; overall occupancy donut; today's arrivals & departures; attention-needed (unpaid balances, conflicts). **Reception:** arrivals, departures, rooms ready, today's arrivals list with status, quick actions (New booking, Check-in, Room status). **Accounts:** collected, pending, refunds, payment status by stream (rooms / weddings / pool), reconciliation exceptions | Change date, drill into lists, export summary |
| 2 | `/bookings/calendar` | **Booking Calendar** | Manager, Reception | Stat strip (total, occupied, reserved, on hold, available, occupancy next 14 days); 7/14/30-day range; rooms grouped by type (collapsible) vs dates; available-inventory row; bars coloured by status; **unassigned reservations** tray; legend | Click bar → booking drawer; Move / Reassign; Create booking; Block dates; conflict warnings |
| 3 | `/bookings` | **Reservations** | Manager, Reception, Accounts | Reference, guest, dates, nights, room type/unit, status, total, balance; search + filters (status, type, date, source) | View, edit, cancel, resend confirmation email, add note |
| 4 | `/rooms` | **Room Operations** | Manager, Reception, Housekeeping | Stat strip (total, available, occupied, reserved, cleaning, maintenance, occupancy ring); tabs Rooms / Housekeeping / Maintenance / Today's Activity; filters (type, status, floor), grid/list toggle; room cards by floor (number, type, status chip, guest + dates or photo, housekeeping + maintenance state) | Room drawer (guest, stay, housekeeping, maintenance, history); Update status; mark clean / inspected; flag maintenance; add note |
| 5 | `/rates` | **Rates & Inventory** | Manager, Owner (approve) | Stat strip (total, available tonight, booked tonight, occupancy, blocked, avg nightly rate); 7/14/30D; matrix per room type: availability (coloured by scarcity), rate, min stay; totals row; tabs Availability & Rates / Occupancy / Restrictions | Edit drawer (room type, date range, nightly rate, available inventory, close to sale, min/max stay, applies to); Bulk edit; Export |
| 6 | `/pool` | **Pool & Day Passes** | Manager, Reception, Accounts | Stat strip (daily capacity, passes sold, bookings, avg occupancy, conflicts); week/day/month; time-slot × day grid with booked/capacity and remaining; pool party blocks; tabs Calendar / Capacity / Bookings list / Pool parties | Reservation drawer; New reservation; Sell passes; Move / Reschedule; Cancel |
| 7 | `/events` | **Events & Weddings** | Owner, Manager, Reception (enquiries) | Stat strip (total, confirmed, tentative holds, enquiries, conflicts); month/week/agenda calendar with venue filter; tabs Calendar / Events list / Enquiries & Holds / Venue availability / Packages; legend | Event drawer (overview, linked room allocation, resources & services, notes, activity, conflict banner + resolve); Create event; Convert enquiry; Hold dates |
| 8 | `/payments` | **Payments & Accounts** | Accounts, Owner | Collected, pending, refunds; transactions table (method, status, booking, date); outstanding balances; reconciliation exceptions | Record offline payment; issue receipt/invoice; request / approve refund (audited) |
| 9 | `/guests` | **Guest Directory** | Reception, Manager | Search, profile list, visit history, total spend | Open profile, edit contact, see bookings |
| 10 | `/front-desk` | **Check-in / Check-out** | Reception | Today's arrivals and departures with room readiness and balance due | Check in (assign ready room), check out (settle balance → room to "dirty") |
| 11 | drawer + `/bookings/:ref` | **Booking Detail** | Reception, Manager, Accounts | Timeline, guests, room(s), charges, payments, notes, audit history | Edit, move, cancel, record payment, add note |
| 12 | `/bookings/new` | **New Booking Wizard** | Reception, Manager | Steps: dates & guests → available rooms & rates → guest details → payment (deposit / full / pay at desk) → confirmation | Hold is created on step 2, confirmed on the last step |

Later: 13 Packages & Offers, 14 Reports & Analytics, 15 Content, 16 Staff & Permissions, 17 Settings & Policies.

## 5. Sample data (clearly marked "Sample data" in the UI)

| Item | Sample value | Source |
|---|---|---|
| Room types | Suite, Deluxe Room, Dormitory | Public website |
| Nightly rates | Suite ₹4,500 · Deluxe ₹3,500 · Dormitory ₹1,200 | Public website |
| Physical rooms | 24 units over 3 floors (6 Suites, 12 Deluxe, 6 Dormitory) | **Assumed** — mockups show 24; real counts come from the WordPress audit |
| Pool | ₹500 adult / ₹400 child per day; pool party ₹25,000; 4 daily slots × 25 guests | Prices from the website; slots/capacity **assumed** from the mockups (website says 50 persons) |
| Events | Wedding Venue Package ₹3,50,000/day; venues Banquet Hall, Main Lawn, Garden Terrace, Poolside | Prices from the website; venue list **assumed** |
| Guests & bookings | Generated around "today" so every screen has live-looking data | Synthetic |

## 6. Quality bar

Same as the website: WCAG AA contrast, keyboard operable (drawers trap focus and close on Escape), visible focus, reduced motion respected, no horizontal scroll at 1280+ for the page (wide grids scroll inside their own container), tablet-friendly (reception may use a tablet) down to 1024px; below that the shell collapses to a top bar + menu.
