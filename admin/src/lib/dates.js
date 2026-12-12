// Date helpers. Business dates are plain "YYYY-MM-DD" strings in the property's
// timezone (Asia/Kolkata); we never put stay dates through UTC conversions.

const pad = (n) => String(n).padStart(2, "0");

/** Local calendar date for a Date object, as YYYY-MM-DD. */
export function toISODate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Parse YYYY-MM-DD as a local date (midday, so DST/offsets never shift the day). */
export function parseISODate(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function today() {
  return toISODate(new Date());
}

export function addDays(iso, n) {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

/** Whole days from a to b (b - a). */
export function diffDays(a, b) {
  return Math.round((parseISODate(b) - parseISODate(a)) / 86400000);
}

/** Inclusive list of dates from start for `count` days. */
export function dateRange(start, count) {
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}

/** True when [aStart, aEnd) and [bStart, bEnd) overlap (half-open, like PostgreSQL daterange). */
export function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

export function startOfMonth(iso) {
  return iso.slice(0, 8) + "01";
}

export function addMonths(iso, n) {
  const d = parseISODate(startOfMonth(iso));
  d.setMonth(d.getMonth() + n);
  return toISODate(d);
}

export function daysInMonth(iso) {
  const d = parseISODate(startOfMonth(iso));
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

/** Monday-based weekday index (0 = Mon … 6 = Sun). */
export function weekdayIndex(iso) {
  return (parseISODate(iso).getDay() + 6) % 7;
}

export function startOfWeek(iso) {
  return addDays(iso, -weekdayIndex(iso));
}

export function isWeekend(iso) {
  const w = weekdayIndex(iso);
  return w >= 4 && w <= 5; // Fri, Sat nights are weekend nights
}

const fmt = (opts) => new Intl.DateTimeFormat("en-IN", opts);
const dayMonth = fmt({ day: "numeric", month: "short" });
const weekdayShort = fmt({ weekday: "short" });
const full = fmt({ weekday: "short", day: "numeric", month: "short", year: "numeric" });
const monthYear = fmt({ month: "long", year: "numeric" });

export const formatDayMonth = (iso) => dayMonth.format(parseISODate(iso)); // "12 Dec"
export const formatWeekday = (iso) => weekdayShort.format(parseISODate(iso)); // "Fri"
export const formatFullDate = (iso) => full.format(parseISODate(iso)); // "Fri, 12 Dec 2026"
export const formatMonthYear = (iso) => monthYear.format(parseISODate(iso)); // "December 2026"

export function formatRange(start, end) {
  return `${formatDayMonth(start)} – ${formatDayMonth(end)}`;
}

export function formatTime(iso) {
  return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}
