// Helpers for the Rates & Inventory screen.
import { formatDayMonth, formatWeekday } from "../../lib/dates";

/** Availability cell colours (mockup 4 legend). */
export const AVAIL = {
  available: { label: "Available", cell: "bg-st-confirmed-bg text-st-confirmed", dot: "bg-st-confirmed" },
  low: { label: "Low (1–2)", cell: "bg-st-hold-bg text-st-hold", dot: "bg-st-hold" },
  soldout: { label: "Sold out (0)", cell: "bg-st-occupied-bg text-st-occupied", dot: "bg-st-occupied" },
  closed: { label: "Closed / blocked", cell: "hatch text-st-blocked", dot: "bg-st-blocked" },
};

export function availKind(day) {
  if (day.closed) return "closed";
  if (day.available === 0) return "soldout";
  if (day.available <= 2) return "low";
  return "available";
}

/** Occupancy colour bands: < 50% green, 50–79% amber, ≥ 80% red. */
export function occTone(x) {
  if (x == null) return "bg-st-blocked-bg text-st-blocked";
  if (x >= 0.8) return "bg-st-occupied-bg text-st-occupied";
  if (x >= 0.5) return "bg-st-hold-bg text-st-hold";
  return "bg-st-available-bg text-st-available";
}

export const OCC_LEGEND = [
  { label: "< 50%", className: "bg-st-available" },
  { label: "50 – 79%", className: "bg-st-hold" },
  { label: "≥ 80%", className: "bg-st-occupied" },
];

/** Share of a type's units that are taken on an open day (null when closed). */
export const dayOccupancy = (day, units) => (day.closed || !units ? null : (units - day.available) / units);

/** Average occupancy of a type across the open days in view. */
export function typeOccupancy(t) {
  const open = t.days.filter((d) => !d.closed);
  if (!open.length || !t.totalUnits) return null;
  return open.reduce((s, d) => s + (t.totalUnits - d.available), 0) / (open.length * t.totalUnits);
}

/** Totals row: availability sum and occupancy of open inventory per date. */
export function totalsFor(types, dates) {
  return dates.map((date, i) => {
    let avail = 0;
    let units = 0;
    for (const t of types) {
      const d = t.days[i];
      avail += d.available;
      if (!d.closed) units += t.totalUnits;
    }
    return { date, available: avail, occupancy: units ? (units - avail) / units : null };
  });
}

const csvCell = (v) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** CSV of the visible matrix. Money in rupees. */
export function matrixCsv(types, dates) {
  const header = ["Room type", "Units", "Metric", ...dates.map((d) => `${formatWeekday(d)} ${formatDayMonth(d)} (${d})`)];
  const rows = [header];
  for (const t of types) {
    const base = [t.roomType.name, t.totalUnits];
    rows.push([...base, "Available", ...t.days.map((d) => (d.closed ? "Closed" : d.available))]);
    rows.push([...base, "Rate (INR)", ...t.days.map((d) => Math.round(d.rate / 100))]);
    rows.push([...base, "Min stay", ...t.days.map((d) => d.minStay)]);
    rows.push([...base, "Max stay", ...t.days.map((d) => d.maxStay ?? "")]);
  }
  const totals = totalsFor(types, dates);
  rows.push(["Total", types.reduce((s, t) => s + t.totalUnits, 0), "Available", ...totals.map((t) => t.available)]);
  rows.push(["Total", "", "Occupancy %", ...totals.map((t) => (t.occupancy == null ? "" : Math.round(t.occupancy * 100)))]);
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
}

export function downloadText(filename, text, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob(["﻿" + text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
