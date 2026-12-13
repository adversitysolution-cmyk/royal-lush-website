# Phase 1 — WordPress booking audit

Reviewed the public site and WordPress booking configuration on 12 December 2026. The review was read-only. Production room settings, booking status, and payment behavior still need reconciliation with resort staff before cutover.

| Area | Finding and implementation handoff |
|---|---|
| Room inventory | The audit identified three overnight room types. WordPress also models pool and venue products as accommodations. In the new system, model these as separate products and confirm the physical room roster before importing inventory. |
| Occupancy | Suite listing and per-guest configuration differ. Confirm permitted adult, child, and total guest counts before publishing checkout rules. |
| Rates and restrictions | WordPress uses room rates, seasonal and weekend entries, and different stay limits for rooms and event packages. Verify date-level prices and rules before enabling production quotes. |
| Checkout | Verify the current MotoPress-to-payment flow and decide the switch-over policy with the resort. Razorpay integration is scheduled for the final phase. |
| Bookings to migrate | A guest-redacted export was attempted, but the download was blocked and no file was retained. Reconcile bookings that overlap the cutover date, including stays already in progress, against the room roster and any external calendars. |
| Pool and events | Confirm sale periods, capacity accounting, and which room, pool, and venue resources each wedding package allocates. |

The staged API uses configured room rules and nightly rates. Demo inventory is for preview only. See the [architecture and delivery phases](ARCHITECTURE.md) for the implementation handoff.
