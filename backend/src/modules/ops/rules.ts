// Pure business rules for the pool, events and staff permissions.
// No database access here, so every rule is unit-testable on its own.

export const STAFF_ROLES = ["owner", "manager", "reception", "accounts", "content_editor"] as const;
export type Role = (typeof STAFF_ROLES)[number];
export type Method = "upi" | "card" | "netbanking" | "cash" | "bank_transfer";
export const METHODS: readonly Method[] = ["upi", "card", "netbanking", "cash", "bank_transfer"];

export class OpsError extends Error {
  readonly statusCode: number;
  readonly title: string;
  readonly detail?: string;
  constructor(statusCode: number, title: string, detail?: string) {
    super(title);
    this.statusCode = statusCode;
    this.title = title;
    this.detail = detail;
  }
}

// ---------- Permissions (mirrors admin/src/auth/roles.jsx) ----------
export const canViewOps = (role: Role) => role === "owner" || role === "manager" || role === "reception" || role === "accounts";
export const canManagePool = (role: Role) => role === "manager" || role === "reception";
export const canManageEvents = (role: Role) => role === "manager";
export const canEnquireEvents = (role: Role) => role === "manager" || role === "reception";
export const canCollectPayments = (role: Role) => role === "owner" || role === "reception" || role === "accounts";

// ---------- Dates ----------
const ISO = /^\d{4}-\d{2}-\d{2}$/;
export function assertDate(value: string, field: string): string {
  if (!ISO.test(value)) throw new OpsError(422, "Invalid date", `${field} must be YYYY-MM-DD.`);
  const d = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value) throw new OpsError(422, "Invalid date", `${field} is not a real calendar date.`);
  return value;
}

export function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Inclusive number of days between two dates (end >= start). */
export function inclusiveDays(start: string, end: string): number {
  return Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000) + 1;
}

// ---------- Pool ----------
export type PoolProduct = {
  kind: "day_pass" | "party";
  adult_price_paise: number | null;
  child_price_paise: number | null;
  flat_price_paise: number | null;
};

export type Headcount = { kind: "day_pass" | "party"; adults: number; children: number; partyGuests: number | null };

export function validateHeadcount(h: Headcount, capacity: number) {
  if (h.kind === "party") {
    if (!h.partyGuests || h.partyGuests < 1) throw new OpsError(422, "Party size needed", "Enter how many guests the pool party has.");
    if (h.partyGuests > capacity) throw new OpsError(409, "Too many guests", `This slot allows at most ${capacity} people.`);
    return;
  }
  const total = h.adults + h.children;
  if (total < 1) throw new OpsError(422, "Guests needed", "Add at least one guest to the pass.");
  if (total > capacity) throw new OpsError(409, "Too many guests", `This slot allows at most ${capacity} people.`);
}

export function poolPriceTotal(product: PoolProduct, h: Headcount): number {
  if (product.kind === "party") return product.flat_price_paise ?? 0;
  return h.adults * (product.adult_price_paise ?? 0) + h.children * (product.child_price_paise ?? 0);
}

/** Capacity rule for one slot on one day, given the reservations already held for it. */
export type Held = { kind: "day_pass" | "party"; headcount: number };
export function checkSlotCapacity(capacity: number, held: Held[], wanted: Headcount & { headcount: number }) {
  const party = held.find((r) => r.kind === "party");
  if (wanted.kind === "party") {
    if (held.length > 0) throw new OpsError(409, "Slot not empty", "A pool party needs the whole slot. Move the existing guests first.");
    return;
  }
  if (party) throw new OpsError(409, "Slot reserved", "A pool party has this slot.");
  const booked = held.reduce((s, r) => s + r.headcount, 0);
  const left = capacity - booked;
  if (wanted.headcount > left) throw new OpsError(409, "Not enough places", `Only ${Math.max(0, left)} places left in this slot.`);
}

// ---------- Events ----------
export type EventPackage = {
  price_per_day_paise: number;
  multi_day_price_per_day_paise: number | null;
  min_days: number;
  max_days: number;
  deposit_percent: number;
};

export function eventPricing(pkg: EventPackage, days: number) {
  if (days < pkg.min_days || days > pkg.max_days) {
    throw new OpsError(422, "Stay length not allowed", `This package runs ${pkg.min_days} to ${pkg.max_days} days.`);
  }
  const perDay = days > 1 && pkg.multi_day_price_per_day_paise != null ? pkg.multi_day_price_per_day_paise : pkg.price_per_day_paise;
  const total = perDay * days;
  const deposit = Math.round((total * pkg.deposit_percent) / 100);
  return { total, deposit, perDay };
}

export const ACTIVE_EVENT_STATUSES = ["tentative", "confirmed"] as const;

const EVENT_TRANSITIONS: Record<string, readonly string[]> = {
  enquiry: ["tentative", "cancelled"],
  tentative: ["confirmed", "enquiry", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: ["enquiry"],
};

export function assertEventTransition(from: string, to: string) {
  if (from === to) return;
  if (!EVENT_TRANSITIONS[from]?.includes(to)) {
    throw new OpsError(409, "Status change not allowed", `An event can't move from ${from} to ${to}.`);
  }
}

const POOL_TRANSITIONS: Record<string, readonly string[]> = {
  confirmed: ["completed", "no_show", "cancelled"],
  completed: [],
  no_show: ["confirmed"],
  cancelled: ["confirmed"],
};

export function assertPoolTransition(from: string, to: string) {
  if (from === to) return;
  if (!POOL_TRANSITIONS[from]?.includes(to)) {
    throw new OpsError(409, "Status change not allowed", `A pool booking can't move from ${from} to ${to}.`);
  }
}

// ---------- Payments ----------
export function assertPayment(amountPaise: number, totalPaise: number, paidPaise: number) {
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) throw new OpsError(422, "Invalid amount", "Enter an amount greater than zero.");
  if (amountPaise > totalPaise - paidPaise) {
    throw new OpsError(409, "Too much", `Only ${totalPaise - paidPaise} paise is due on this booking.`);
  }
}

// ---------- References ----------
const ALPHABET = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export function referenceFrom(random: () => number, prefix: "PP" | "EV"): string {
  let out = "";
  for (let i = 0; i < 6; i++) out += ALPHABET[Math.floor(random() * ALPHABET.length)];
  return `${prefix}-${out}`;
}
