// Extra sample-data endpoints used by Payments & Accounts (screen 8) and the
// Guest Directory (screen 9). Same conventions as ./index.js: money is integer
// paise, every mutation is audited through commit(), and each function maps to
// an endpoint the backend will expose (noted above it).

import { db, commit, delay, ApiError } from "./mock/store";

const clone = (x) => structuredClone(x);
const guestById = (id) => db.guests.find((g) => g.id === id);

const ACTIVE_BOOKING = new Set(["hold", "pending_approval", "confirmed", "checked_in"]);
const ACTIVE_EVENT = new Set(["tentative", "confirmed"]);

/** Who may approve or decline refunds — mirrors the "payments.refund" permission. */
const REFUND_ROLES = new Set(["owner", "accounts"]);
const EXPORT_ROLES = new Set(["owner", "accounts"]);
const GUEST_EDIT_ROLES = new Set(["manager", "reception"]);

/**
 * GET /admin/balances — bookings, events and pool reservations that still owe money.
 * Returns one row per item with a common shape.
 */
export async function listOutstanding() {
  await delay();
  const rows = [];
  for (const b of db.bookings) {
    if (!ACTIVE_BOOKING.has(b.status)) continue;
    const balance = b.total - b.amountPaid;
    if (balance <= 0) continue;
    const type = db.roomTypes.find((t) => t.id === b.typeId);
    rows.push({
      reference: b.reference,
      domain: "room",
      title: type?.name ?? "Room stay",
      status: b.status,
      statusKind: "booking",
      start: b.checkIn,
      end: b.checkOut,
      guest: clone(guestById(b.guestId)),
      total: b.total,
      paid: b.amountPaid,
      balance,
    });
  }
  for (const e of db.events) {
    if (!ACTIVE_EVENT.has(e.status)) continue;
    const balance = e.total - e.amountPaid;
    if (balance <= 0) continue;
    rows.push({
      reference: e.id,
      domain: "event",
      title: e.title,
      status: e.status,
      statusKind: "event",
      start: e.startDate,
      end: e.endDate,
      guest: clone(guestById(e.clientId)),
      total: e.total,
      paid: e.amountPaid,
      balance,
    });
  }
  for (const r of db.pool) {
    if (r.status !== "confirmed") continue;
    const balance = r.total - r.amountPaid;
    if (balance <= 0) continue;
    rows.push({
      reference: r.id,
      domain: "pool",
      title: r.kind === "party" ? "Pool party" : "Day passes",
      status: "confirmed",
      statusKind: "booking",
      start: r.date,
      end: r.date,
      guest: clone(guestById(r.guestId)),
      total: r.total,
      paid: r.amountPaid,
      balance,
    });
  }
  return rows.sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : b.balance - a.balance));
}

/** POST /admin/refunds/{id}/approve — refund_pending → refunded. Owner / Accounts only; audited. */
export async function approveRefund(id, { role, actor = "Accounts" } = {}) {
  await delay(160);
  if (!REFUND_ROLES.has(role)) throw new ApiError(403, "Not allowed", "Only Owner or Accounts can approve refunds.");
  const p = db.payments.find((x) => x.id === id);
  if (!p) throw new ApiError(404, "Refund not found");
  if (p.status !== "refund_pending") throw new ApiError(409, "Already processed", "This refund is no longer waiting for approval.");
  p.status = "refunded";
  p.approvedBy = actor;
  p.approvedAt = new Date().toISOString();
  const target = db.bookings.find((b) => b.reference === p.reference) ?? db.events.find((e) => e.id === p.reference) ?? db.pool.find((r) => r.id === p.reference);
  if (target) target.amountPaid = Math.max(0, target.amountPaid + p.amount); // p.amount is negative
  commit({ actor, action: "refund.approve", entity: p.reference, detail: { payment: id, amount: -p.amount } });
  return clone(p);
}

/** POST /admin/refunds/{id}/decline — refund_pending → failed with a reason. Audited. */
export async function declineRefund(id, { role, actor = "Accounts", reason } = {}) {
  await delay(160);
  if (!REFUND_ROLES.has(role)) throw new ApiError(403, "Not allowed", "Only Owner or Accounts can decline refunds.");
  if (!reason?.trim()) throw new ApiError(422, "Reason required", "Add a short reason for declining.");
  const p = db.payments.find((x) => x.id === id);
  if (!p) throw new ApiError(404, "Refund not found");
  if (p.status !== "refund_pending") throw new ApiError(409, "Already processed", "This refund is no longer waiting for approval.");
  p.status = "failed";
  p.note = `${p.note ? `${p.note} · ` : ""}Declined: ${reason.trim()}`;
  commit({ actor, action: "refund.decline", entity: p.reference, detail: { payment: id, reason: reason.trim() } });
  return clone(p);
}

/** POST /admin/exports — records a financial export in the audit log (permission-gated). */
export async function logFinanceExport({ kind, rows, filters }, { role, actor = "Accounts" } = {}) {
  await delay(60);
  if (!EXPORT_ROLES.has(role)) throw new ApiError(403, "Not allowed", "Financial exports need Accounts or Owner access.");
  commit({ actor, action: "finance.export", entity: kind, detail: { rows, filters } });
  return true;
}

/** POST /admin/payments/{id}/documents — email a receipt or issue an invoice (audited). */
export async function logPaymentDocument(id, type, { actor = "Accounts" } = {}) {
  await delay(120);
  const p = db.payments.find((x) => x.id === id);
  if (!p) throw new ApiError(404, "Payment not found");
  const g = guestById(p.guestId);
  if (type === "receipt_email" && !g?.email) throw new ApiError(422, "No email on file", "Add the guest's email before sending a receipt.");
  commit({ actor, action: type === "receipt_email" ? "receipt.email" : "invoice.issue", entity: p.reference, detail: { payment: id } });
  return { email: g?.email ?? null };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** PATCH /admin/guests/{id} — edit contact details. Reception / Manager only; audited. */
export async function updateGuestContact(id, patch, { role, actor = "Reception" } = {}) {
  await delay(160);
  if (!GUEST_EDIT_ROLES.has(role)) throw new ApiError(403, "Not allowed", "Only Reception or Manager can edit guest details.");
  const g = guestById(id);
  if (!g) throw new ApiError(404, "Guest not found");
  const next = {
    name: (patch.name ?? g.name).trim(),
    email: (patch.email ?? g.email).trim().toLowerCase(),
    phone: (patch.phone ?? g.phone).trim(),
    city: (patch.city ?? g.city).trim(),
  };
  const errors = {};
  if (next.name.length < 2) errors.name = "Enter the guest's full name.";
  if (!EMAIL_RE.test(next.email)) errors.email = "Enter a valid email address.";
  if (next.phone.replace(/[^\d]/g, "").length < 10) errors.phone = "Enter a phone number with at least 10 digits.";
  if (Object.keys(errors).length) {
    const err = new ApiError(422, "Check the highlighted fields");
    err.fields = errors;
    throw err;
  }
  if (db.guests.some((x) => x.id !== id && x.email === next.email)) {
    const err = new ApiError(409, "Email already used", "Another guest profile has this email.");
    err.fields = { email: "Another guest profile has this email." };
    throw err;
  }
  const changed = Object.fromEntries(Object.entries(next).filter(([k, v]) => g[k] !== v));
  Object.assign(g, next);
  commit({ actor, action: "guest.update", entity: id, detail: { fields: Object.keys(changed) } });
  return clone(g);
}
