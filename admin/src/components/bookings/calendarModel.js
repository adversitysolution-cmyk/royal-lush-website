// Pure helpers that turn getCalendar() data into what the Booking Calendar draws.

import { addDays, dateRange, diffDays, overlaps } from "../../lib/dates";
import { maintenanceEnd } from "../../api/bookings-extra";

export const ACTIVE = new Set(["hold", "pending_approval", "confirmed", "checked_in"]);
/** Statuses that hold a room on a given night (past nights included). */
export const HOLDS_ROOM = new Set([...ACTIVE, "checked_out"]);

export const STATUS_FILTERS = [
  { value: "", label: "Status: All" },
  { value: "confirmed", label: "Confirmed" },
  { value: "checked_in", label: "Checked-in" },
  { value: "checked_out", label: "Checked-out" },
  { value: "hold", label: "On hold / Pending" },
];

export function matchesStatus(b, status) {
  if (!status) return true;
  if (status === "hold") return b.status === "hold" || b.status === "pending_approval";
  return b.status === status;
}

/** Bar geometry in day columns, with half-day offsets (check-in afternoon → check-out morning). */
export function span(start, end, from, days, half = true) {
  const off = half ? 0.5 : 0;
  const a = diffDays(from, start) + off;
  const b = diffDays(from, end) + off;
  const left = Math.max(0, a);
  const right = Math.min(days, b);
  return { left, width: right - left, clipLeft: a < 0, clipRight: b > days, visible: right > left };
}

/** Normalise blocks + the maintenance flag into one list of hatched spans. */
export function rowBlocks(row, today) {
  const list = row.blocks.map((k) => ({ ...k, kind: "block" }));
  const m = row.unit.maintenance;
  if (m) {
    const start = m.reportedAt ?? today;
    list.push({ id: `maint-${row.unit.id}`, unitId: row.unit.id, start, end: maintenanceEnd(m, today), reason: `Maintenance – ${m.issue}`, kind: "maintenance" });
  }
  return list;
}

/** Overlaps that need staff attention: double bookings, bookings on blocked nights, arrivals into rooms under maintenance. */
export function findConflicts(rows, today) {
  const out = [];
  for (const row of rows) {
    const live = row.bookings.filter((b) => ACTIVE.has(b.status));
    for (let i = 0; i < live.length; i++) {
      for (let j = i + 1; j < live.length; j++) {
        if (overlaps(live[i].checkIn, live[i].checkOut, live[j].checkIn, live[j].checkOut)) {
          out.push({ booking: live[j], unit: row.unit, with: `${live[i].reference} (${live[i].guest.name})`, kind: "double" });
        }
      }
      for (const k of rowBlocks(row, today)) {
        if (k.kind === "maintenance" && live[i].status === "checked_in") continue;
        if (overlaps(live[i].checkIn, live[i].checkOut, k.start, k.end)) {
          out.push({ booking: live[i], unit: row.unit, with: k.reason, kind: k.kind });
        }
      }
    }
  }
  return out;
}

/** Is this unit free on night `d` (by what the calendar shows)? */
export function freeOn(row, d, today) {
  const next = addDays(d, 1);
  if (row.bookings.some((b) => HOLDS_ROOM.has(b.status) && overlaps(b.checkIn, b.checkOut, d, next))) return false;
  return !rowBlocks(row, today).some((k) => overlaps(k.start, k.end, d, next));
}

/** Stat strip for the anchor night + occupancy across the visible range. */
export function stats(rows, from, days, anchor, today) {
  const next = addDays(anchor, 1);
  let occupied = 0;
  let reserved = 0;
  let onHold = 0;
  let blocked = 0;
  for (const row of rows) {
    const here = row.bookings.filter((b) => HOLDS_ROOM.has(b.status) && overlaps(b.checkIn, b.checkOut, anchor, next));
    if (here.some((b) => b.status === "checked_in" || b.status === "checked_out")) occupied++;
    else if (here.some((b) => b.status === "confirmed")) reserved++;
    else if (here.some((b) => b.status === "hold" || b.status === "pending_approval")) onHold++;
    else if (rowBlocks(row, today).some((k) => overlaps(k.start, k.end, anchor, next))) blocked++;
  }
  let nights = 0;
  for (const d of dateRange(from, days)) {
    const n = addDays(d, 1);
    for (const row of rows) if (row.bookings.some((b) => HOLDS_ROOM.has(b.status) && overlaps(b.checkIn, b.checkOut, d, n))) nights++;
  }
  const total = rows.length;
  return {
    total,
    occupied,
    reserved,
    onHold,
    blocked,
    available: total - occupied - reserved - onHold - blocked,
    occupancy: total ? nights / (total * days) : 0,
  };
}
