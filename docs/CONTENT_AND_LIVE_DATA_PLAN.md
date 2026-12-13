# Content and live data plan

Status: proposal for review. Nothing in this document is built yet unless marked "done".

## 1. The principle

Every fact that the owner or staff can change must live in the database and be edited in the admin portal. The website must not ship copies of those facts.

| Class | Examples | Where it lives | Website behaviour |
|---|---|---|---|
| **Editorial copy** | Home page headings, About text, Contact details, Footer, navigation, FAQs, testimonials wording | Frontend code | Stays in the frontend. Changing it needs a deploy, which is acceptable because it rarely changes. |
| **Managed catalogue** | Room types, room photos, room descriptions, included items, amenities, pool passes and slots, pool party packages, banquet venues, banquet packages, gallery photos | Backend database, edited in the admin portal (owner) | Fetched from the API on every visit. No hardcoded values. |
| **Prices and rates** | Nightly room rates, pool prices, event package prices, deposit rules | Backend database, edited in the admin portal | Fetched from the API. Shown exactly as stored. |
| **Live inventory** | Room availability by date, pool capacity by slot, venue holds, bookings | Backend database, changed by bookings and staff | Fetched from the API when the guest picks dates. Never cached for long. |

Today, the frontend still contains hardcoded copies of room prices and pool/banquet prices, and the room photos are in the frontend folder. Those must move.

## 2. What is already done

- Room types, room units, room content and photos are in the live database (24 rooms: 6 suites, 12 deluxe, 6 dormitory). Loaded from the sample layout and the website's content.
- The website's rooms list, room page and home room cards read from the API.
- Pool products, slots, event venues and event packages exist in the database, with staff screens for pool and events.
- Front desk (check-in, check-out, room cleaning) is live for reception.

## 3. What is missing

1. **No editing screens for the owner.** Room content, photos, rates, pool prices and banquet packages can only be changed in the database today.
2. **No public read endpoints for pool and banquet.** The website still shows pool and banquet prices from its own code.
3. **No rates for sale.** Room nightly rates are not set, so bookings are closed (the site shows "Booking Enquiry").
4. **No image storage.** Photos are files in the website folder. An admin needs to upload photos that the website can show.
5. **Built-in fallbacks.** When the API is down, the website falls back to its built-in copy of the rooms. Once the API is the only source, the fallback should show "temporarily unavailable" instead of stale data.
6. **Owner dashboards.** The owner (super admin) dashboard from the mockups is not built. Only reception's front desk is.

## 4. Backend work

### 4.1 Public read endpoints (no sign-in, cached briefly)

| Endpoint | Returns | Status |
|---|---|---|
| `GET /api/v1/rooms`, `GET /api/v1/rooms/{slug}` | Room types, photos, content, from-price | Done |
| `GET /api/v1/availability` | Rooms free for dates, with prices | Done (needs rates) |
| `GET /api/v1/pool/passes` | Active pool passes and party packages with prices | New |
| `GET /api/v1/pool/availability?date=` | Slot capacity for a date | New (same data as the staff grid, public fields only) |
| `GET /api/v1/banquet/venues` | Venues with photos, capacity, description | New |
| `GET /api/v1/banquet/packages` | Packages with prices and what's included | New |
| `GET /api/v1/gallery` | Photos marked for the website, by section | New |

Public responses expose only the fields a guest may see. No guest data, no internal notes, no unit codes beyond what the website shows.

### 4.2 Admin write endpoints (owner, sign-in required, origin-checked, audited)

- **Room types:** create, edit content, edit max guests, set active/inactive, reorder.
- **Room photos:** upload, set cover, reorder, delete.
- **Room rates:** set nightly rates for a date range; set open/closed for sale; set minimum and maximum stay.
- **Room units:** add, rename, set floor, set maintenance window (existing), retire.
- **Pool:** products (passes, party packages) with prices and active flag; slot times and capacity.
- **Banquet/events:** venues (capacity, photos, description) and packages (prices, inclusions, deposit percentage).
- **Gallery:** photos and their section.

Every write records who changed what, the old and new values, and the time (the audit log already exists).

### 4.3 Images

Photos must not stay in the website folder. Options (decision needed, see section 7):

- **A.** Vercel Blob storage: simplest, sits next to the existing Vercel projects, pay-as-you-go.
- **B.** Cloudinary: image resizing and a free tier, separate account.
- **C.** Amazon S3 with CloudFront: most control, more setup.

Uploads are checked for type and size, resized to a standard width, and stored under a random name. The database keeps the public URL.

## 5. Frontend work

1. Remove the room, pool and banquet data copies from the website code (`frontend/src/data/rooms.js` keeps only editorial text such as headings and section copy, not prices or photos).
2. Make the live API the only source for rooms, pool, banquet and gallery. Remove the build switches (`VITE_LIVE_ROOM_*`) so there's one behaviour.
3. Show loading states and a clear "temporarily unavailable" message with a retry. No stale fallback.
4. Booking: when rates are set for a room, the room page shows a live availability search for chosen dates and the real total. Until then, the page shows "Enquire" with the phone and email from the Contact content.
5. Pool and banquet pages read prices and packages from the API. Pool and banquet text (descriptions, what's included) also comes from the database, so the owner can change it.

## 6. Admin (owner) screens

The owner signs in and sees a CMS area next to the operations screens:

- **Rooms & content:** list of room types, edit content, photos, included items, amenities, active toggle.
- **Rates & inventory:** the existing Rates & Inventory screen from the mockups, wired to real data (set rates, open/close for sale, units).
- **Pool:** passes and party packages with prices; slot times and capacity.
- **Events & banquet:** venues and packages with prices, inclusions, deposit.
- **Gallery:** photos by section.
- **Dashboard:** the owner dashboard from the mockup (occupancy, arrivals, departures, revenue) once payments exist.

Roles: owner edits everything in the CMS. Manager can change rates and availability for sale but not content. Reception and accounts do not see the CMS.

## 7. Decisions needed before building

1. **Image storage:** A (Vercel Blob), B (Cloudinary) or C (S3)? Recommendation: A, since it is in the same account as the sites.
2. **Open for sale:** should rooms become bookable on the website as soon as rates are set, or only after the owner approves each change? Recommendation: bookable as soon as rates are set, with a "Test" setting until the owner confirms.
3. **Real room numbers:** the 24 room numbers and floors are still the sample layout. Please send the real list, or confirm the sample is right.
4. **Pool and banquet content:** should the current prices and descriptions on the website be the starting values in the database? Recommendation: yes, the owner reviews them in the CMS once it exists.
5. **Website fallback:** if the API is down, show "temporarily unavailable" (recommended) or keep the last copy the browser saw?

## 8. Order of work

1. Decisions above (you).
2. Public read endpoints for pool, banquet and gallery, plus the cache rules. Backend tests.
3. Image storage and upload endpoint. Backend tests.
4. Admin write endpoints for room content, photos, rates and units. Backend tests.
5. Owner CMS screens in the admin portal (rooms & content, rates, pool, events & banquet, gallery).
6. Website: switch rooms, pool and banquet to the API, remove the copies and the build switches, add the availability search on room pages.
7. Load the starting content into the database and check each page against the admin.
8. Deploy the API, admin and website; check on the live site.

Each step is tested before the next one starts. Nothing in steps 2–7 changes the public site until step 6 is deployed.
