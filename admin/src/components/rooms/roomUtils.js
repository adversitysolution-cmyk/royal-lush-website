// Shared helpers for the Room Operations screen.
import { HOUSEKEEPING } from "../../lib/status";

/** Housekeeping workflow: dirty → in progress → clean → inspected (ready / released for check-in). */
export const HK_FLOW = ["dirty", "in_progress", "clean", "inspected"];

export const HK_ACTIONS = [
  { value: "dirty", label: "Needs cleaning", hint: "Send to the housekeeping queue" },
  { value: "in_progress", label: "Cleaning in progress", hint: "A housekeeper is in the room" },
  { value: "clean", label: "Mark clean", hint: "Cleaned, awaiting inspection" },
  { value: "inspected", label: "Inspected – ready", hint: "Released for check-in" },
];

/** The one-click next step for a room's housekeeping state. */
export function nextHousekeeping(hk) {
  if (hk === "dirty") return { to: "in_progress", label: "Start cleaning" };
  if (hk === "in_progress") return { to: "clean", label: "Mark clean" };
  if (hk === "clean") return { to: "inspected", label: "Inspect & release" };
  return null;
}

// Sample amenity checklist per room type (real inventory comes from the property system).
export const AMENITIES = {
  suite: ["King bed", "Living area", "Air conditioning", "Smart TV", "Mini bar", "Bathtub", "Balcony", "Wi-Fi"],
  deluxe: ["Queen bed", "Air conditioning", "Smart TV", "Tea / coffee maker", "Rain shower", "Wi-Fi"],
  dormitory: ["Bunk beds", "Lockers", "Shared bathroom", "Ceiling fans", "Wi-Fi"],
};

export const STATUS_ORDER = { available: 0, reserved: 1, occupied: 2, cleaning: 3, maintenance: 4 };

export const SORTS = [
  { value: "code-asc", label: "Room no. ↑" },
  { value: "code-desc", label: "Room no. ↓" },
  { value: "status", label: "Status" },
  { value: "type", label: "Room type" },
];

export function sortRooms(list, sort) {
  const s = [...list];
  if (sort === "code-desc") return s.sort((a, b) => b.code.localeCompare(a.code));
  if (sort === "status") return s.sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.code.localeCompare(b.code));
  if (sort === "type") return s.sort((a, b) => a.roomType.name.localeCompare(b.roomType.name) || a.code.localeCompare(b.code));
  return s.sort((a, b) => a.code.localeCompare(b.code));
}

/** "2026-12-12T18:30" for <input type="datetime-local">, `hours` from now. */
export function localDateTime(hoursFromNow = 4) {
  const d = new Date(Date.now() + hoursFromNow * 3600000);
  d.setMinutes(0, 0, 0);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatEta(iso) {
  if (!iso) return "No ETA";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

export function formatStamp(iso) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

/** Human sentence for a room audit entry. */
export function describeAudit(a) {
  const d = a.detail ?? {};
  if (a.action === "room.update") {
    if (d.housekeeping) return `Housekeeping → ${HOUSEKEEPING[d.housekeeping]?.label ?? d.housekeeping}`;
    if ("maintenance" in d) return d.maintenance ? `Maintenance flagged: ${d.maintenance.issue}` : "Maintenance resolved";
    if (d.note) return `Note: ${d.note}`;
  }
  if (a.action === "room.block") return `Blocked ${d.start} – ${d.end}: ${d.reason}`;
  return a.action;
}
