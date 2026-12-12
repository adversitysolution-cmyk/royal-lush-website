// Admin API used by every screen. Today it runs on the in-memory sample data;
// each function maps to an endpoint in api/openapi.yaml (noted above it) so it
// can be swapped for a real fetch() call without touching the screens.

import { db, commit, delay, ApiError } from "./mock/store";
import { POOL_SLOTS, POOL_PRODUCTS, VENUES, EVENT_PACKAGES, nightlyRate } from "./mock/seed";
import { addDays, dateRange, diffDays, overlaps, startOfWeek, toISODate } from "../lib/dates";

export { ApiError, POOL_SLOTS, POOL_PRODUCTS, VENUES, EVENT_PACKAGES };

const ACTIVE = new Set(["hold", "pending_approval", "confirmed", "checked_in"]);
const OCCUPYING = new Set([...ACTIVE, "checked_out", "no_show"]);
const clone = (x) => structuredClone(x);

export const getToday = () => db.today;

// ---------------- Lookups ----------------
const guestById = (id) => db.guests.find((g) => g.id === id);
const unitById = (id) => db.units.find((u) => u.id === id);
const typeById = (id) => db.roomTypes.find((t) => t.id === id);

function expandBooking(b) {
  const unit = b.unitId ? unitById(b.unitId) : null;
  return {
    ...clone(b),
    guest: clone(guestById(b.guestId)),
    unit: unit ? { id: unit.id, code: unit.code, floor: unit.floor, housekeeping: unit.housekeeping, maintenance: clone(unit.maintenance) } : null,
    roomType: clone(typeById(b.typeId)),
    balance: Math.max(0, b.total - b.amountPaid),
  };
}

// ---------------- Catalogue ----------------
/** GET /admin/room-types */
export async function listRoomTypes() {
  await delay();
  return clone(db.roomTypes).map((t) => ({ ...t, units: db.units.filter((u) => u.typeId === t.id).length }));
}

/** GET /admin/rooms — physical units with today's live status. */
export async function listRooms() {
  await delay();
  const today = db.today;
  return db.units.map((u) => {
    const current = db.bookings.find((b) => b.unitId === u.id && b.status === "checked_in");
    const arriving = db.bookings.find((b) => b.unitId === u.id && b.checkIn === today && b.status === "confirmed");
    const next = db.bookings
      .filter((b) => b.unitId === u.id && ACTIVE.has(b.status) && b.checkIn > today)
      .sort((a, b) => (a.checkIn < b.checkIn ? -1 : 1))[0];
    const block = db.blocks.find((k) => k.unitId === u.id && k.start <= today && today < k.end);
    let status = "available";
    if (u.maintenance || block) status = "maintenance";
    else if (current) status = "occupied";
    else if (arriving) status = "reserved";
    else if (u.housekeeping === "dirty" || u.housekeeping === "in_progress") status = "cleaning";
    return {
      ...clone(u),
      roomType: clone(typeById(u.typeId)),
      status, // available | occupied | reserved | cleaning | maintenance
      currentBooking: current ? expandBooking(current) : arriving ? expandBooking(arriving) : null,
      nextBooking: next ? expandBooking(next) : null,
      block: block ? clone(block) : null,
    };
  });
}

/** PATCH /admin/rooms/{id} — housekeeping / maintenance / note. */
export async function updateRoom(unitId, patch, actor = "Staff") {
  await delay();
  const u = unitById(unitId);
  if (!u) throw new ApiError(404, "Room not found");
  if (patch.housekeeping) u.housekeeping = patch.housekeeping;
  if ("maintenance" in patch) u.maintenance = patch.maintenance;
  if (patch.note) u.notes.unshift({ at: new Date().toISOString(), by: actor, text: patch.note });
  commit({ actor, action: "room.update", entity: u.code, detail: patch });
  return clone(u);
}

// ---------------- Bookings ----------------
/** GET /admin/bookings */
export async function listBookings({ q = "", status, typeId, from, to, source, domain = "room" } = {}) {
  await delay();
  const needle = q.trim().toLowerCase();
  return db.bookings
    .filter((b) => b.domain === domain)
    .filter((b) => !status || (Array.isArray(status) ? status.includes(b.status) : b.status === status))
    .filter((b) => !typeId || b.typeId === typeId)
    .filter((b) => !source || b.source === source)
    .filter((b) => !from || b.checkOut > from)
    .filter((b) => !to || b.checkIn <= to)
    .map(expandBooking)
    .filter(
      (b) =>
        !needle ||
        b.reference.toLowerCase().includes(needle) ||
        b.guest.name.toLowerCase().includes(needle) ||
        b.guest.email.includes(needle) ||
        b.guest.phone.replace(/\s/g, "").includes(needle.replace(/\s/g, "")) ||
        b.unit?.code.includes(needle)
    )
    .sort((a, b) => (a.checkIn < b.checkIn ? 1 : -1));
}

/** GET /admin/bookings/{reference} */
export async function getBooking(reference) {
  await delay();
  const b = db.bookings.find((x) => x.reference === reference);
  if (!b) throw new ApiError(404, "Booking not found");
  const payments = db.payments.filter((p) => p.reference === reference);
  return { ...expandBooking(b), payments: clone(payments) };
}

/** A maintenance flag blocks a room from today until the day its repair is due to finish. */
function maintenanceCovers(m, checkIn, checkOut) {
  if (!m) return false;
  const until = m.eta ? addDays(toISODate(new Date(m.eta)), 1) : addDays(db.today, 1);
  return overlaps(db.today, until, checkIn, checkOut);
}

export function unitFree(unitId, checkIn, checkOut, ignoreRef) {
  const clash = db.bookings.some(
    (b) => b.unitId === unitId && b.reference !== ignoreRef && ACTIVE.has(b.status) && overlaps(b.checkIn, b.checkOut, checkIn, checkOut)
  );
  const blocked = db.blocks.some((k) => k.unitId === unitId && overlaps(k.start, k.end, checkIn, checkOut));
  return !clash && !blocked && !maintenanceCovers(unitById(unitId)?.maintenance, checkIn, checkOut);
}

/** GET /availability (admin flavour: returns free physical units per type with prices). */
export async function searchAvailability({ checkIn, checkOut, adults = 1, children = 0 }) {
  await delay();
  if (!checkIn || !checkOut || checkOut <= checkIn) throw new ApiError(422, "Invalid dates", "Check-out must be after check-in.");
  const nights = diffDays(checkIn, checkOut);
  return db.roomTypes.map((t) => {
    const freeUnits = db.units.filter((u) => u.typeId === t.id && unitFree(u.id, checkIn, checkOut));
    const nightly = dateRange(checkIn, nights).map((d) => ({ date: d, rate: rateFor(t.id, d) }));
    const closed = dateRange(checkIn, nights).some((d) => db.rates.closed[`${t.id}|${d}`]);
    const fits = adults <= t.maxAdults && children <= t.maxChildren;
    return {
      roomType: clone(t),
      units: freeUnits.map((u) => ({ id: u.id, code: u.code, floor: u.floor })),
      nightly,
      total: nightly.reduce((s, n) => s + n.rate, 0),
      bookable: fits && !closed && freeUnits.length > 0,
      reason: !fits ? "Too many guests for this room type" : closed ? "Closed to sale" : freeUnits.length ? null : "Sold out",
    };
  });
}

export const BREAKFAST_PER_NIGHT = 50000; // ₹500 per room per night for the "Breakfast included" rate plan

/** Unique, readable booking reference like RL-7K3Q9X (survives hot reloads). */
function newReference() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let ref;
  do {
    ref = "RL-" + Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  } while (db.bookings.some((b) => b.reference === ref));
  return ref;
}
/** POST /admin/bookings — manual booking. Revalidates availability like the backend will. */
export async function createBooking({ typeId, unitId = null, checkIn, checkOut, adults, children = 0, guest, ratePlan = "Standard", payment = null, source = "phone", note }, actor = "Reception") {
  await delay(200);
  if (unitId && !unitFree(unitId, checkIn, checkOut)) throw new ApiError(409, "Room no longer available", "Another booking took this room for those dates. Pick another room.");
  if (!unitId) {
    // "Assign later": there must still be a room of this type free after other unassigned bookings.
    const free = db.units.filter((u) => u.typeId === typeId && unitFree(u.id, checkIn, checkOut)).length;
    const waiting = db.bookings.filter((b) => !b.unitId && b.typeId === typeId && ACTIVE.has(b.status) && overlaps(b.checkIn, b.checkOut, checkIn, checkOut)).length;
    if (free - waiting <= 0) throw new ApiError(409, "Sold out", "No rooms of this type are left for those dates.");
  }
  let g = db.guests.find((x) => x.email.toLowerCase() === guest.email.toLowerCase());
  if (!g) {
    g = { id: `g-${db.guests.length + 1}`, name: guest.name, email: guest.email, phone: guest.phone, city: guest.city || "", createdAt: db.today };
    db.guests.push(g);
  }
  const nights = diffDays(checkIn, checkOut);
  const breakfast = ratePlan === "Breakfast included" ? BREAKFAST_PER_NIGHT * nights : 0;
  const total = dateRange(checkIn, nights).reduce((s, d) => s + rateFor(typeId, d), 0) + breakfast;
  const amountPaid = payment?.amount ?? 0;
  const reference = newReference();
  const booking = {
    reference,
    domain: "room",
    status: "confirmed",
    unitId,
    typeId,
    guestId: g.id,
    checkIn,
    checkOut,
    nights,
    adults,
    children,
    total,
    amountPaid,
    source,
    ratePlan,
    notes: note ? [{ at: new Date().toISOString(), by: actor, text: note }] : [],
    createdAt: db.today,
    holdExpiresAt: null,
    history: [{ at: new Date().toISOString(), status: "confirmed", by: actor }],
  };
  db.bookings.push(booking);
  if (amountPaid) {
    db.payments.unshift({ id: `PAY-M${Date.now().toString(36).toUpperCase()}`, domain: "room", reference, guestId: g.id, amount: amountPaid, method: payment.method, provider: null, providerRef: null, status: payment.method === "cash" || payment.method === "bank_transfer" ? "pending_verification" : "captured", date: db.today, kind: amountPaid < total ? "deposit" : "full" });
  }
  commit({ actor, action: "booking.create", entity: reference });
  return expandBooking(booking);
}

/** PATCH /admin/bookings/{reference} — move/reassign, extend, status, note. */
export async function updateBooking(reference, patch, actor = "Staff") {
  await delay(160);
  const b = db.bookings.find((x) => x.reference === reference);
  if (!b) throw new ApiError(404, "Booking not found");
  const next = { unitId: patch.unitId !== undefined ? patch.unitId : b.unitId, checkIn: patch.checkIn ?? b.checkIn, checkOut: patch.checkOut ?? b.checkOut };
  if (next.unitId && (patch.unitId !== undefined || patch.checkIn || patch.checkOut) && !unitFree(next.unitId, next.checkIn, next.checkOut, reference)) {
    throw new ApiError(409, "Conflict", "That room is already booked or blocked for those dates.");
  }
  if (next.unitId && unitById(next.unitId).typeId !== b.typeId && !patch.allowTypeChange) {
    throw new ApiError(422, "Different room type", "Moving to another room type changes the price. Confirm the type change first.");
  }
  Object.assign(b, next);
  if (patch.unitId && patch.allowTypeChange) b.typeId = unitById(patch.unitId).typeId;
  b.nights = diffDays(b.checkIn, b.checkOut);
  if (patch.checkIn || patch.checkOut || patch.allowTypeChange) b.total = dateRange(b.checkIn, b.nights).reduce((s, d) => s + rateFor(b.typeId, d), 0);
  if (patch.status && patch.status !== b.status) {
    b.history.push({ at: new Date().toISOString(), status: patch.status, by: actor, reason: patch.reason });
    b.status = patch.status;
    if (patch.status === "checked_out" && b.unitId) unitById(b.unitId).housekeeping = "dirty";
  }
  if (patch.note) b.notes.unshift({ at: new Date().toISOString(), by: actor, text: patch.note });
  commit({ actor, action: "booking.update", entity: reference, detail: patch });
  return expandBooking(b);
}

/** POST /admin/bookings/{reference}/payments — record an offline payment. */
export async function recordPayment(reference, { amount, method, note }, actor = "Reception") {
  await delay(160);
  const b = db.bookings.find((x) => x.reference === reference);
  const target = b ?? db.events.find((e) => e.id === reference) ?? db.pool.find((p) => p.id === reference);
  if (!target) throw new ApiError(404, "Not found");
  if (amount <= 0) throw new ApiError(422, "Invalid amount", "Enter an amount greater than zero.");
  target.amountPaid += amount;
  db.payments.unshift({
    id: `PAY-R${Date.now().toString(36)}`,
    domain: b ? "room" : target.id.startsWith("EV") ? "event" : "pool",
    reference,
    guestId: target.guestId ?? target.clientId,
    amount,
    method,
    provider: null,
    providerRef: null,
    status: "pending_verification",
    date: db.today,
    kind: target.amountPaid < target.total ? "deposit" : "balance",
    note,
  });
  commit({ actor, action: "payment.record", entity: reference, detail: { amount, method } });
  return true;
}

// ---------------- Calendar ----------------
/** GET /admin/calendar */
export async function getCalendar(from, days) {
  await delay();
  const to = addDays(from, days);
  const rows = db.units.map((u) => ({
    unit: { id: u.id, code: u.code, floor: u.floor, typeId: u.typeId, maintenance: clone(u.maintenance) },
    bookings: db.bookings
      .filter((b) => b.unitId === u.id && OCCUPYING.has(b.status) && overlaps(b.checkIn, b.checkOut, from, to))
      .map(expandBooking),
    blocks: db.blocks.filter((k) => k.unitId === u.id && overlaps(k.start, k.end, from, to)).map(clone),
  }));
  const unassigned = db.bookings.filter((b) => !b.unitId && ACTIVE.has(b.status) && b.checkOut > db.today).map(expandBooking);
  const availability = dateRange(from, days).map((d) => ({
    date: d,
    free: db.units.filter((u) => unitFree(u.id, d, addDays(d, 1))).length,
  }));
  return { from, days, roomTypes: clone(db.roomTypes), rows, unassigned, availability };
}

/** POST /admin/blocked-dates */
export async function blockDates({ unitId, start, end, reason }, actor = "Manager") {
  await delay();
  if (!unitFree(unitId, start, end)) throw new ApiError(409, "Conflict", "There are bookings in that range. Move them first.");
  const block = { id: `blk-${Date.now().toString(36)}`, unitId, start, end, reason };
  db.blocks.push(block);
  commit({ actor, action: "room.block", entity: unitById(unitId).code, detail: block });
  return block;
}

// ---------------- Rates ----------------
export function rateFor(typeId, date) {
  const o = db.rates.overrides[`${typeId}|${date}`];
  return o?.rate ?? nightlyRate(typeById(typeId), date);
}

/** GET /admin/rates?from&days */
export async function getRates(from, days) {
  await delay();
  const dates = dateRange(from, days);
  return {
    dates,
    types: db.roomTypes.map((t) => {
      const units = db.units.filter((u) => u.typeId === t.id);
      return {
        roomType: clone(t),
        totalUnits: units.length,
        days: dates.map((d) => {
          const o = db.rates.overrides[`${t.id}|${d}`] ?? {};
          const closed = Boolean(db.rates.closed[`${t.id}|${d}`]);
          const free = closed ? 0 : units.filter((u) => unitFree(u.id, d, addDays(d, 1))).length;
          return { date: d, available: free, rate: rateFor(t.id, d), minStay: o.minStay ?? 1, maxStay: o.maxStay ?? null, closed, overridden: Boolean(o.rate) };
        }),
      };
    }),
  };
}

/** PUT /admin/rates — bulk update a date range for one room type. */
export async function updateRates({ typeId, dates, rate, minStay, maxStay, closed }, actor = "Manager") {
  await delay(180);
  for (const d of dates) {
    const key = `${typeId}|${d}`;
    const o = { ...(db.rates.overrides[key] ?? {}) };
    if (rate != null) o.rate = rate;
    if (minStay != null) o.minStay = minStay;
    if (maxStay !== undefined) o.maxStay = maxStay;
    db.rates.overrides[key] = o;
    if (closed != null) {
      if (closed) db.rates.closed[key] = true;
      else delete db.rates.closed[key];
    }
  }
  commit({ actor, action: "rates.update", entity: typeId, detail: { from: dates[0], to: dates.at(-1), rate, minStay, closed } });
  return true;
}

// ---------------- Pool ----------------
/** GET /admin/pool?from&days */
export async function getPool(from, days) {
  await delay();
  const dates = dateRange(from, days);
  const res = db.pool.filter((r) => dates.includes(r.date) && r.status !== "cancelled");
  return {
    slots: POOL_SLOTS,
    products: POOL_PRODUCTS,
    dates,
    grid: dates.map((d) => ({
      date: d,
      slots: POOL_SLOTS.map((s) => {
        const here = res.filter((r) => r.date === d && r.slotId === s.id);
        const party = here.find((r) => r.kind === "party");
        const booked = party ? s.capacity : here.reduce((sum, r) => sum + r.adults + r.children, 0);
        return { slotId: s.id, capacity: s.capacity, booked, party: party ? { ...clone(party), guest: clone(guestById(party.guestId)) } : null, reservations: here.length };
      }),
    })),
    reservations: res.map((r) => ({ ...clone(r), guest: clone(guestById(r.guestId)) })),
  };
}

/** POST /admin/pool/reservations */
export async function createPoolReservation({ date, slotId, kind = "day_pass", adults = 0, children = 0, guest, payment }, actor = "Reception") {
  await delay(180);
  const slot = POOL_SLOTS.find((s) => s.id === slotId);
  const here = db.pool.filter((r) => r.date === date && r.slotId === slotId && r.status !== "cancelled");
  if (here.some((r) => r.kind === "party")) throw new ApiError(409, "Slot reserved", "A pool party has this slot.");
  const used = here.reduce((s, r) => s + r.adults + r.children, 0);
  if (kind === "party" && here.length) throw new ApiError(409, "Slot not empty", "Pool parties need an empty slot; move existing passes first.");
  if (kind === "day_pass" && used + adults + children > slot.capacity) throw new ApiError(409, "Not enough capacity", `Only ${slot.capacity - used} places left in this slot.`);
  let g = db.guests.find((x) => x.email.toLowerCase() === guest.email.toLowerCase());
  if (!g) {
    g = { id: `g-${db.guests.length + 1}`, ...guest, createdAt: db.today };
    db.guests.push(g);
  }
  const total = kind === "party" ? POOL_PRODUCTS[1].flatPrice : adults * POOL_PRODUCTS[0].adultPrice + children * POOL_PRODUCTS[0].childPrice;
  const r = { id: `${kind === "party" ? "PP" : "DP"}-${Date.now().toString(36).toUpperCase()}`, kind, date, slotId, guestId: g.id, adults, children, total, amountPaid: payment?.amount ?? 0, status: "confirmed" };
  db.pool.push(r);
  commit({ actor, action: "pool.create", entity: r.id });
  return { ...clone(r), guest: clone(g) };
}

/** PATCH /admin/pool/reservations/{id} */
export async function updatePoolReservation(id, patch, actor = "Staff") {
  await delay();
  const r = db.pool.find((x) => x.id === id);
  if (!r) throw new ApiError(404, "Reservation not found");
  if (patch.date || patch.slotId) {
    const date = patch.date ?? r.date;
    const slotId = patch.slotId ?? r.slotId;
    const slot = POOL_SLOTS.find((s) => s.id === slotId);
    const here = db.pool.filter((x) => x.id !== id && x.date === date && x.slotId === slotId && x.status !== "cancelled");
    const used = here.reduce((s, x) => s + x.adults + x.children, 0);
    if (here.some((x) => x.kind === "party") || (r.kind === "party" && here.length) || used + r.adults + r.children > slot.capacity) {
      throw new ApiError(409, "Not enough capacity", "That slot can't take this reservation.");
    }
    r.date = date;
    r.slotId = slotId;
  }
  if (patch.status) r.status = patch.status;
  commit({ actor, action: "pool.update", entity: id, detail: patch });
  return clone(r);
}

// ---------------- Events ----------------
/** GET /admin/events */
export async function listEvents({ from, to, status, venueId } = {}) {
  await delay();
  return db.events
    .filter((e) => (!from || e.endDate >= from) && (!to || e.startDate <= to))
    .filter((e) => !status || e.status === status)
    .filter((e) => !venueId || e.venueId === venueId)
    .map((e) => ({ ...clone(e), client: clone(guestById(e.clientId)), venue: VENUES.find((v) => v.id === e.venueId), package: EVENT_PACKAGES.find((p) => p.id === e.packageId), balance: Math.max(0, e.total - e.amountPaid) }))
    .sort((a, b) => (a.startDate < b.startDate ? -1 : 1));
}

/** Venue double-bookings among active events. */
export async function eventConflicts() {
  await delay(60);
  const active = db.events.filter((e) => ["confirmed", "tentative"].includes(e.status));
  const out = [];
  for (let i = 0; i < active.length; i++)
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i], b = active[j];
      if (a.venueId === b.venueId && overlaps(a.startDate, addDays(a.endDate, 1), b.startDate, addDays(b.endDate, 1))) out.push({ a: a.id, b: b.id, venueId: a.venueId });
    }
  // Same-day events on different venues that share guests/space are flagged by staff (conflictWith).
  for (const e of active) if (e.conflictWith) out.push({ a: e.id, b: active.find((x) => x.title === e.conflictWith)?.id, venueId: e.venueId, note: "Same day as another event — check timing and shared spaces." });
  return out;
}

/** POST /admin/events | PATCH /admin/events/{id} */
export async function saveEvent(event, actor = "Manager") {
  await delay(180);
  if (event.id) {
    const e = db.events.find((x) => x.id === event.id);
    if (!e) throw new ApiError(404, "Event not found");
    Object.assign(e, event);
    commit({ actor, action: "event.update", entity: e.id });
    return clone(e);
  }
  const pkg = EVENT_PACKAGES.find((p) => p.id === event.packageId) ?? EVENT_PACKAGES[0];
  const days = diffDays(event.startDate, event.endDate) + 1;
  const perDay = days > 1 && pkg.multiDayPricePerDay ? pkg.multiDayPricePerDay : pkg.pricePerDay;
  let client = db.guests.find((g) => g.email.toLowerCase() === event.client.email.toLowerCase());
  if (!client) {
    client = { id: `g-${db.guests.length + 1}`, ...event.client, createdAt: db.today };
    db.guests.push(client);
  }
  const e = {
    id: `EV-${300 + db.events.length}`,
    title: event.title,
    type: event.type,
    status: event.status ?? "enquiry",
    venueId: event.venueId,
    packageId: pkg.id,
    startDate: event.startDate,
    endDate: event.endDate,
    days,
    guests: event.guests,
    clientId: client.id,
    timeline: event.timeline ?? { setup: "", event: "", teardown: "" },
    roomsBlocked: event.roomsBlocked ?? 0,
    resources: event.resources ?? [],
    total: perDay * days,
    amountPaid: 0,
    notes: [],
    conflictWith: null,
  };
  db.events.push(e);
  commit({ actor, action: "event.create", entity: e.id });
  return clone(e);
}

// ---------------- Payments ----------------
/** GET /admin/payments */
export async function listPayments({ status, domain, method, q = "" } = {}) {
  await delay();
  const n = q.toLowerCase();
  return db.payments
    .filter((p) => !status || p.status === status)
    .filter((p) => !domain || p.domain === domain)
    .filter((p) => !method || p.method === method)
    .map((p) => ({ ...clone(p), guest: clone(guestById(p.guestId)) }))
    .filter((p) => !n || p.reference.toLowerCase().includes(n) || p.guest?.name.toLowerCase().includes(n) || p.id.toLowerCase().includes(n));
}

/** POST /admin/payments/{id}/verify */
export async function verifyPayment(id, actor = "Accounts") {
  await delay();
  const p = db.payments.find((x) => x.id === id);
  if (!p) throw new ApiError(404, "Payment not found");
  p.status = "captured";
  commit({ actor, action: "payment.verify", entity: id });
  return clone(p);
}

/** POST /admin/refunds — requires refund permission; audited. */
export async function requestRefund({ reference, paymentId, amount, reason }, actor = "Accounts") {
  await delay(180);
  const p = paymentId ? db.payments.find((x) => x.id === paymentId && x.amount > 0) : db.payments.find((x) => x.reference === reference && x.amount > 0 && x.status === "captured");
  if (!p) throw new ApiError(404, "No payment to refund");
  if (p.status !== "captured") throw new ApiError(409, "Payment not verified", "Only received, verified payments can be refunded.");
  if (amount <= 0 || amount > p.amount) throw new ApiError(422, "Invalid amount", "Refund must be more than zero and no more than the amount paid.");
  db.payments.unshift({ id: `PAY-F${Date.now().toString(36)}`, domain: p.domain, reference, guestId: p.guestId, amount: -amount, method: p.method, provider: p.provider, providerRef: null, status: "refund_pending", date: db.today, kind: "refund", note: reason });
  commit({ actor, action: "refund.request", entity: reference, detail: { amount, reason } });
  return true;
}

// ---------------- Guests ----------------
/** GET /admin/guests */
export async function listGuests({ q = "" } = {}) {
  await delay();
  const n = q.toLowerCase();
  return db.guests
    .filter((g) => !n || g.name.toLowerCase().includes(n) || g.email.includes(n) || g.phone.replace(/\s/g, "").includes(n.replace(/\s/g, "")))
    .map((g) => {
      const stays = db.bookings.filter((b) => b.guestId === g.id && b.status !== "cancelled");
      const spend = db.payments.filter((p) => p.guestId === g.id).reduce((s, p) => s + p.amount, 0);
      const last = stays.filter((b) => b.checkIn <= db.today).map((b) => b.checkIn).sort().at(-1) ?? null;
      return { ...clone(g), stays: stays.length, spend, lastStay: last };
    })
    .sort((a, b) => (a.name < b.name ? -1 : 1));
}

/** GET /admin/guests/{id} */
export async function getGuest(id) {
  await delay();
  const g = guestById(id);
  if (!g) throw new ApiError(404, "Guest not found");
  return {
    ...clone(g),
    bookings: db.bookings.filter((b) => b.guestId === id).map(expandBooking),
    pool: db.pool.filter((r) => r.guestId === id).map(clone),
    events: db.events.filter((e) => e.clientId === id).map(clone),
    payments: db.payments.filter((p) => p.guestId === id).map(clone),
  };
}

// ---------------- Dashboard ----------------
/** GET /admin/dashboard?date */
export async function getDashboard(date = db.today) {
  await delay();
  const roomBookings = db.bookings.filter((b) => b.domain === "room");
  const occupiedOn = (d) => roomBookings.filter((b) => OCCUPYING.has(b.status) && b.status !== "no_show" && b.unitId && b.checkIn <= d && d < b.checkOut).length;
  const total = db.units.length;
  const occupied = occupiedOn(date);
  const arrivals = roomBookings.filter((b) => b.checkIn === date && ACTIVE.has(b.status)).map(expandBooking);
  const departures = roomBookings.filter((b) => b.checkOut === date && b.unitId && (ACTIVE.has(b.status) || b.status === "checked_out")).map(expandBooking);
  const trend = dateRange(addDays(date, -29), 30).map((d) => ({ date: d, occupancy: occupiedOn(d) / total }));
  const weekStart = startOfWeek(date);
  const heatmap = dateRange(addDays(weekStart, -7), 35).map((d) => ({ date: d, occupancy: occupiedOn(d) / total }));
  const byType = db.roomTypes.map((t) => {
    const units = db.units.filter((u) => u.typeId === t.id);
    const occ = units.filter((u) => roomBookings.some((b) => b.unitId === u.id && OCCUPYING.has(b.status) && b.checkIn <= date && date < b.checkOut)).length;
    return { roomType: clone(t), total: units.length, occupied: occ, outOfService: units.filter((u) => u.maintenance).length };
  });
  const paymentsToday = db.payments.filter((p) => p.date === date);
  const revenueToday = paymentsToday.filter((p) => p.amount > 0).reduce((s, p) => s + p.amount, 0);
  const sumBy = (pred) => db.payments.filter(pred).reduce((s, p) => s + p.amount, 0);
  const last30 = addDays(date, -29);
  const revenue30 = {
    rooms: sumBy((p) => p.domain === "room" && p.amount > 0 && p.date >= last30),
    pool: sumBy((p) => p.domain === "pool" && p.amount > 0 && p.date >= last30),
    events: sumBy((p) => p.domain === "event" && p.amount > 0 && p.date >= last30),
  };
  const roomRevenueTonight = roomBookings.filter((b) => b.unitId && OCCUPYING.has(b.status) && b.checkIn <= date && date < b.checkOut).reduce((s, b) => s + b.total / b.nights, 0);
  const outstanding = [...roomBookings.filter((b) => ACTIVE.has(b.status)), ...db.events.filter((e) => ["confirmed", "tentative"].includes(e.status))].reduce((s, x) => s + Math.max(0, x.total - x.amountPaid), 0);
  const conflicts = await eventConflicts();
  return {
    date,
    rooms: {
      total,
      occupied,
      available: db.units.filter((u) => !u.maintenance && !roomBookings.some((b) => b.unitId === u.id && OCCUPYING.has(b.status) && b.status !== "no_show" && b.checkIn <= date && date < b.checkOut)).length,
      outOfService: db.units.filter((u) => u.maintenance).length,
      occupancy: occupied / total,
      // Average of the previous 7 nights, for "vs last 7 days".
      occupancyPrev7: dateRange(addDays(date, -7), 7).reduce((s, d) => s + occupiedOn(d), 0) / (7 * total),
    },
    arrivals,
    departures,
    roomsReady: db.units.filter(
      (u) => ["clean", "inspected"].includes(u.housekeeping) && !u.maintenance && !roomBookings.some((b) => b.unitId === u.id && b.status === "checked_in")
    ).length,
    trend,
    heatmap,
    byType,
    revenueToday,
    revenue30,
    adr: occupied ? Math.round(roomRevenueTonight / occupied) : 0,
    cancellations30: roomBookings.filter((b) => b.status === "cancelled" && b.createdAt >= last30).length,
    bookings30: roomBookings.filter((b) => b.createdAt >= last30).length,
    outstanding,
    finance: {
      collected30: sumBy((p) => p.amount > 0 && p.status === "captured" && p.date >= last30),
      pendingVerification: sumBy((p) => p.status === "pending_verification"),
      refunds30: -sumBy((p) => p.amount < 0 && p.date >= last30),
      exceptions: db.payments.filter((p) => p.status === "pending_verification" || p.status === "refund_pending").length,
    },
    attention: {
      unpaidArrivals: arrivals.filter((b) => b.balance > 0).length,
      conflicts: conflicts.length,
      holds: roomBookings.filter((b) => b.status === "hold").length,
      holdsExpiring: roomBookings.filter((b) => b.status === "hold" && b.holdExpiresAt && new Date(b.holdExpiresAt) - Date.now() < 3600000).length,
      maintenance: db.units.filter((u) => u.maintenance).length,
    },
  };
}

/** GET /admin/audit */
export async function listAudit(limit = 50) {
  await delay(60);
  return clone(db.audit.slice(0, limit));
}
