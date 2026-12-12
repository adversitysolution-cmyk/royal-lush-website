import { HOUSEKEEPING } from "../../lib/status";
import { formatFullDate } from "../../lib/dates";

export const READY_STATES = new Set(["clean", "inspected"]);

/** Is a room (from listRooms) ready to receive a guest right now? */
export function isRoomReady(room) {
  return Boolean(room) && !room.maintenance && room.status !== "maintenance" && room.status !== "occupied" && READY_STATES.has(room.housekeeping);
}

/**
 * Readiness of an arrival's assigned room.
 * Returns { ok, label, tone, reason } — tone is a text colour class.
 */
export function roomReadiness(booking, room) {
  if (!booking.unitId) return { ok: false, label: "Not assigned", tone: "text-st-hold", reason: "Assign a ready room first." };
  if (!room) return { ok: false, label: "Checking…", tone: "text-muted", reason: "Loading room status…" };
  if (room.maintenance || room.status === "maintenance") return { ok: false, label: "Maintenance", tone: "text-st-blocked", reason: `Room ${room.code} is out of service${room.maintenance ? ` (${room.maintenance.issue})` : ""} — assign another room.` };
  if (room.status === "occupied" && room.currentBooking?.reference !== booking.reference)
    return { ok: false, label: "Still occupied", tone: "text-st-occupied", reason: `The previous guest in room ${room.code} hasn't checked out yet.` };
  const hk = HOUSEKEEPING[room.housekeeping];
  if (!READY_STATES.has(room.housekeeping))
    return { ok: false, label: hk?.label ?? room.housekeeping, tone: hk?.tone ?? "text-muted", reason: `Room ${room.code} isn't ready (${(hk?.label ?? room.housekeeping).toLowerCase()}) — wait for housekeeping or assign a ready room.` };
  return { ok: true, label: hk.label, tone: hk.tone, reason: null };
}

/** Why the Check in button is disabled (null when it's allowed). */
export function checkInBlocker(booking, room, today) {
  if (booking.status === "hold") return "Booking is still on hold — confirm it (take the deposit) before check-in.";
  if (booking.status === "pending_approval") return "Booking is awaiting manager approval.";
  if (booking.status !== "confirmed") return null;
  if (booking.checkIn > today) return `Check-in opens on ${formatFullDate(booking.checkIn)}.`;
  return roomReadiness(booking, room).reason;
}
