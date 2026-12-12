// Extra booking helpers used by the Booking Calendar, Reservations and Booking
// Detail screens. Same contract as ./index.js: async, sample data today, one
// endpoint each (noted above) once backend/ exists.

import { db, commit, delay, ApiError } from "./mock/store";
import { overlaps, toISODate, addDays } from "../lib/dates";

const ACTIVE = new Set(["hold", "pending_approval", "confirmed", "checked_in"]);
const clone = (x) => structuredClone(x);

/** Last calendar day a maintenance flag covers (exclusive end date). */
export function maintenanceEnd(m, fallback) {
  if (!m?.eta) return addDays(fallback, 1);
  return addDays(toISODate(new Date(m.eta)), 1);
}

/**
 * GET /admin/rooms/availability?checkIn&checkOut&ignore
 * Every physical unit with whether it is free for [checkIn, checkOut) and,
 * if not, what is in the way. `ignore` is the booking being moved.
 */
export async function unitAvailability({ checkIn, checkOut, ignore }) {
  await delay(80);
  if (!checkIn || !checkOut || checkOut <= checkIn) throw new ApiError(422, "Invalid dates", "Check-out must be after check-in.");
  return db.units.map((u) => {
    const clash = db.bookings.find(
      (b) => b.unitId === u.id && b.reference !== ignore && ACTIVE.has(b.status) && overlaps(b.checkIn, b.checkOut, checkIn, checkOut)
    );
    const block = db.blocks.find((k) => k.unitId === u.id && overlaps(k.start, k.end, checkIn, checkOut));
    // Mirrors the API: maintenance blocks the room only until the repair's expected finish.
    const maint = Boolean(u.maintenance) && overlaps(db.today, maintenanceEnd(u.maintenance, db.today), checkIn, checkOut);
    let reason = null;
    if (clash) {
      const g = db.guests.find((x) => x.id === clash.guestId);
      reason = `Booked · ${clash.reference}${g ? ` (${g.name})` : ""}`;
    } else if (block) reason = `Blocked · ${block.reason}`;
    else if (maint) reason = `Maintenance · ${u.maintenance.issue}`;
    return { id: u.id, code: u.code, floor: u.floor, typeId: u.typeId, free: !reason, reason };
  });
}

/** DELETE /admin/blocked-dates/{id} */
export async function removeBlock(id, actor = "Manager") {
  await delay();
  const i = db.blocks.findIndex((k) => k.id === id);
  if (i < 0) throw new ApiError(404, "Block not found");
  const [block] = db.blocks.splice(i, 1);
  const unit = db.units.find((u) => u.id === block.unitId);
  commit({ actor, action: "room.unblock", entity: unit?.code ?? block.unitId, detail: block });
  return clone(block);
}

/** GET /admin/audit?entity={reference} — audit trail for one booking. */
export async function bookingAudit(reference) {
  await delay(60);
  return clone(db.audit.filter((a) => a.entity === reference));
}
