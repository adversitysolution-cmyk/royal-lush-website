// Extra sample-data endpoints used by the New Booking wizard (temporary
// inventory hold). They map to the booking-hold endpoints the backend will
// expose; today they work on the same in-memory store as src/api/index.js.
//
//   POST   /admin/booking-holds            placeHold()
//   DELETE /admin/booking-holds/{ref}      releaseHold()
//   POST   /admin/booking-holds/{ref}/confirm   confirmHold()

import { db, commit, delay, ApiError } from "./mock/store";
import { createBooking, unitFree } from "./index";
import { diffDays, overlaps } from "../lib/dates";

export const HOLD_MINUTES = 15;

let holdSeq = 1;
const holdGuestId = (ref) => `g-hold-${ref}`;

/**
 * Hold one physical room of the chosen type while the guest's details and
 * payment are taken. With `unitId` that exact room is held; without it (assign
 * later) any free room of the type is held so inventory can't be oversold.
 * Returns { reference, unitId, unitCode, expiresAt }.
 */
export async function placeHold({ typeId, unitId = null, checkIn, checkOut, adults = 1, children = 0 }, actor = "Reception") {
  await delay(150);
  sweepExpiredHolds();
  let unit;
  if (unitId) {
    if (!unitFree(unitId, checkIn, checkOut)) throw new ApiError(409, "Room no longer available", "Another booking took this room for those dates. Pick another room.");
    unit = db.units.find((u) => u.id === unitId);
  } else {
    unit = db.units.find((u) => u.typeId === typeId && unitFree(u.id, checkIn, checkOut));
    if (!unit) throw new ApiError(409, "Sold out", "The last room of this type was just booked. Pick another room type.");
  }
  const reference = `RL-HOLD${holdSeq++}`;
  const expiresAt = new Date(Date.now() + HOLD_MINUTES * 60000).toISOString();
  db.guests.push({ id: holdGuestId(reference), name: "Booking in progress", email: "", phone: "", city: "", createdAt: db.today, placeholder: true });
  db.bookings.push({
    reference,
    domain: "room",
    status: "hold",
    unitId: unit.id,
    typeId,
    guestId: holdGuestId(reference),
    checkIn,
    checkOut,
    nights: diffDays(checkIn, checkOut),
    adults,
    children,
    total: 0,
    amountPaid: 0,
    source: "phone",
    ratePlan: "Standard",
    notes: [{ at: new Date().toISOString(), by: actor, text: "Temporary hold while a new booking is being taken." }],
    createdAt: db.today,
    holdExpiresAt: expiresAt,
    history: [{ at: new Date().toISOString(), status: "hold", by: actor }],
  });
  commit({ actor, action: "booking.hold", entity: reference, detail: { unit: unit.code, checkIn, checkOut } });
  return { reference, unitId: unit.id, unitCode: unit.code, expiresAt };
}

function detach(reference) {
  const i = db.bookings.findIndex((b) => b.reference === reference && b.status === "hold");
  if (i === -1) return null;
  const [hold] = db.bookings.splice(i, 1);
  const gi = db.guests.findIndex((g) => g.id === holdGuestId(reference));
  const [guest] = gi === -1 ? [null] : db.guests.splice(gi, 1);
  return { hold, guest };
}

/** Drop wizard holds whose time ran out (the backend does this with a scheduled job). */
export function sweepExpiredHolds() {
  const now = new Date().toISOString();
  const stale = db.bookings.filter((b) => b.status === "hold" && b.reference.startsWith("RL-HOLD") && b.holdExpiresAt < now);
  stale.forEach((b) => detach(b.reference));
  return stale.length;
}

/** Give the held room back (wizard cancelled, dates or room changed). */
export async function releaseHold(reference, actor = "Reception") {
  if (!reference) return;
  const removed = detach(reference);
  if (removed) commit({ actor, action: "booking.hold.release", entity: reference });
}

/**
 * Turn the hold into a confirmed reservation. The hold is released and the
 * booking is created in one step; if creation fails (e.g. 409) the hold is put
 * back so the room isn't lost.
 */
export async function confirmHold(reference, booking, actor = "Reception") {
  const removed = reference ? detach(reference) : null;
  try {
    return await createBooking(booking, actor);
  } catch (e) {
    if (removed) {
      db.bookings.push(removed.hold);
      if (removed.guest) db.guests.push(removed.guest);
      commit();
    }
    throw e;
  }
}
