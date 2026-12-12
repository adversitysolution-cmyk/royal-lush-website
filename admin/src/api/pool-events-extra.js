// Extra sample-data endpoints used by the Pool (screen 6) and Events (screen 7)
// pages. Same conventions as ./index.js: each function maps to an endpoint the
// backend will expose, money is integer paise, dates are YYYY-MM-DD strings.

import { db, commit, delay, ApiError } from "./mock/store";
import { POOL_SLOTS, POOL_PRODUCTS, VENUES, EVENT_PACKAGES } from "./mock/seed";
import { addDays, diffDays } from "../lib/dates";

const clone = (x) => structuredClone(x);
const guestById = (id) => db.guests.find((g) => g.id === id);

// ---------------- Pool ----------------
const expandPool = (r) => ({
  ...clone(r),
  guest: clone(guestById(r.guestId)),
  slot: POOL_SLOTS.find((s) => s.id === r.slotId),
  balance: Math.max(0, r.total - r.amountPaid),
});

/** Day-pass price for a party size (paise). */
export function dayPassPrice(adults, children) {
  const p = POOL_PRODUCTS[0];
  return adults * p.adultPrice + children * p.childPrice;
}

/** GET /admin/pool/reservations/{id} */
export async function getPoolReservation(id) {
  await delay(80);
  const r = db.pool.find((x) => x.id === id);
  if (!r) throw new ApiError(404, "Reservation not found");
  return { ...expandPool(r), payments: clone(db.payments.filter((p) => p.reference === id)) };
}

/** GET /admin/pool/reservations?from&to&kind — includes cancelled ones. */
export async function listPoolReservations({ from, to, kind } = {}) {
  await delay();
  return db.pool
    .filter((r) => (!from || r.date >= from) && (!to || r.date <= to))
    .filter((r) => !kind || r.kind === kind)
    .map(expandPool)
    .sort((a, b) => (a.date === b.date ? (a.slotId < b.slotId ? -1 : 1) : a.date < b.date ? -1 : 1));
}

/** PATCH /admin/pool/reservations/{id} — change the party size of a day pass (re-prices it). */
export async function updatePoolGuests(id, { adults, children }, actor = "Staff") {
  await delay(140);
  const r = db.pool.find((x) => x.id === id);
  if (!r) throw new ApiError(404, "Reservation not found");
  if (adults < 1 || children < 0) throw new ApiError(422, "Invalid guests", "At least one adult is required.");
  if (r.kind === "day_pass") {
    const slot = POOL_SLOTS.find((s) => s.id === r.slotId);
    const used = db.pool
      .filter((x) => x.id !== id && x.date === r.date && x.slotId === r.slotId && x.status !== "cancelled")
      .reduce((s, x) => s + x.adults + x.children, 0);
    if (used + adults + children > slot.capacity) throw new ApiError(409, "Not enough capacity", `Only ${slot.capacity - used} places available in this slot.`);
    r.total = dayPassPrice(adults, children);
  }
  r.adults = adults;
  r.children = children;
  commit({ actor, action: "pool.update", entity: id, detail: { adults, children } });
  return expandPool(r);
}

// ---------------- Events ----------------
/** Price of an event from the package rules (paise). */
export function eventPrice(packageId, startDate, endDate) {
  const pkg = EVENT_PACKAGES.find((p) => p.id === packageId) ?? EVENT_PACKAGES[0];
  const days = Math.max(1, diffDays(startDate, endDate) + 1);
  const perDay = days > 1 && pkg.multiDayPricePerDay ? pkg.multiDayPricePerDay : pkg.pricePerDay;
  const total = perDay * days;
  return { pkg, days, perDay, total, deposit: Math.round((total * pkg.depositPercent) / 100) };
}

/** GET /admin/events/{id} — with payments and audit trail. */
export async function getEvent(id) {
  await delay(80);
  const e = db.events.find((x) => x.id === id);
  if (!e) throw new ApiError(404, "Event not found");
  return {
    ...clone(e),
    client: clone(guestById(e.clientId)),
    venue: VENUES.find((v) => v.id === e.venueId),
    package: EVENT_PACKAGES.find((p) => p.id === e.packageId),
    balance: Math.max(0, e.total - e.amountPaid),
    payments: clone(db.payments.filter((p) => p.reference === id)),
    activity: clone(db.audit.filter((a) => a.entity === id)),
  };
}

/** PATCH /admin/events/{id} — reschedule / change package; re-prices and checks the venue. */
export async function rescheduleEvent(id, { startDate, endDate, venueId, packageId }, actor = "Manager") {
  await delay(160);
  const e = db.events.find((x) => x.id === id);
  if (!e) throw new ApiError(404, "Event not found");
  const s = startDate ?? e.startDate;
  const en = endDate ?? e.endDate;
  if (en < s) throw new ApiError(422, "Invalid dates", "The end date must be on or after the start date.");
  const v = venueId ?? e.venueId;
  const clash = db.events.find(
    (x) => x.id !== id && x.venueId === v && ["confirmed", "tentative"].includes(x.status) && x.startDate <= en && s <= x.endDate
  );
  if (clash && ["confirmed", "tentative"].includes(e.status)) {
    throw new ApiError(409, "Venue taken", `${VENUES.find((x) => x.id === v)?.name} is held for “${clash.title}” on those dates.`);
  }
  const price = eventPrice(packageId ?? e.packageId, s, en);
  Object.assign(e, { startDate: s, endDate: en, venueId: v, packageId: price.pkg.id, days: price.days, total: price.total });
  commit({ actor, action: "event.reschedule", entity: id, detail: { startDate: s, endDate: en, venueId: v } });
  return clone(e);
}

/** Active events that occupy a venue on a date (for availability grids). */
export function venueBusy(events, venueId, date) {
  return events.filter((e) => e.venueId === venueId && e.startDate <= date && date <= e.endDate && e.status !== "cancelled");
}

export const nextDays = (from, n) => Array.from({ length: n }, (_, i) => addDays(from, i));

/** First active event (other than `ignoreId`) holding `venueId` between two dates, if any. */
export function findVenueClash(events, { venueId, startDate, endDate, ignoreId }) {
  return events.find(
    (x) => x.id !== ignoreId && x.venueId === venueId && ["confirmed", "tentative"].includes(x.status) && x.startDate <= endDate && startDate <= x.endDate
  );
}

/** POST /admin/events/{id}/status — enquiry → tentative hold → confirmed (or cancelled). Holds and confirmations need a free venue. */
export async function setEventStatus(id, status, actor = "Manager") {
  await delay(140);
  const e = db.events.find((x) => x.id === id);
  if (!e) throw new ApiError(404, "Event not found");
  if (["tentative", "confirmed"].includes(status)) {
    const clash = findVenueClash(db.events, { ...e, ignoreId: id });
    if (clash) throw new ApiError(409, "Venue not free", `${VENUES.find((v) => v.id === e.venueId)?.name} is already held for “${clash.title}”. Change the venue or dates first.`);
  }
  const from = e.status;
  e.status = status;
  commit({ actor, action: `event.${status}`, entity: id, detail: { from, to: status } });
  return clone(e);
}
