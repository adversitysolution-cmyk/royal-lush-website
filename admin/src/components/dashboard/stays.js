// Helpers for the dashboards: arrival / departure wording, sorting, trend maths.

const READY_HK = new Set(["inspected", "clean"]);

/** Reception language: Arrived · Room ready · Expected (+ on hold). */
export function arrivalStatus(b, roomsById) {
  if (b.status === "checked_in") return { label: "Arrived", chip: "bg-st-checkedin-bg text-st-checkedin" };
  if (b.status === "hold" || b.status === "pending_approval") return { label: b.status === "hold" ? "On hold" : "Pending", chip: "bg-st-hold-bg text-st-hold" };
  const room = b.unit && roomsById?.get(b.unit.id);
  if (room?.status === "maintenance") return { label: "Room out of service", chip: "bg-st-occupied-bg text-st-occupied" };
  if (room && READY_HK.has(room.housekeeping) && !room.maintenance && room.status !== "occupied") return { label: "Room ready", chip: "bg-st-available-bg text-st-available" };
  return { label: "Expected", chip: "bg-st-confirmed-bg text-st-confirmed" };
}

export function departureStatus(b) {
  if (b.status === "checked_out") return { label: "Departed", chip: "bg-st-checkedout-bg text-st-checkedout" };
  if (b.status === "checked_in") return { label: b.balance ? "Due out · balance" : "Due out", chip: b.balance ? "bg-st-hold-bg text-st-hold" : "bg-st-confirmed-bg text-st-confirmed" };
  return { label: "Scheduled", chip: "bg-st-confirmed-bg text-st-confirmed" };
}

const ORDER = { checked_in: 1, confirmed: 0, pending_approval: 0, hold: 0, checked_out: 2 };
/** Outstanding work first (not yet arrived / not yet departed), then by name. */
export const byWorkFirst = (a, b) => (ORDER[a.status] ?? 0) - (ORDER[b.status] ?? 0) || (a.guest?.name ?? "").localeCompare(b.guest?.name ?? "");
export const byDepartureWork = (a, b) => (a.status === "checked_out") - (b.status === "checked_out") || (a.guest?.name ?? "").localeCompare(b.guest?.name ?? "");

/** Average occupancy of the 7 nights before the last point of the trend. */
export function avgPrev7(trend) {
  const prev = trend.slice(-8, -1);
  return prev.reduce((s, t) => s + t.occupancy, 0) / (prev.length || 1);
}
