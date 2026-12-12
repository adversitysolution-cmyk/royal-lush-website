// Extra sample-data endpoints for Room Operations (screen 4) and Rates &
// Inventory (screen 5) that the shared API does not cover yet: rate-change
// approvals (owner sign-off) and seasonal rate rules. Same rules as api/index.js:
// each function maps to a future backend endpoint.

import { db, commit, delay, ApiError } from "./mock/store";
import { updateRates } from "./index";
import { dateRange, diffDays } from "../lib/dates";
import { nightlyRate } from "./mock/seed";

const clone = (x) => structuredClone(x);

/** A manager's rate cut deeper than this below the base rate needs the owner's approval. */
export const APPROVAL_THRESHOLD = 0.2;

function approvals() {
  db.rateApprovals ??= [];
  return db.rateApprovals;
}

function seasons() {
  if (!db.seasons) {
    const y = Number(db.today.slice(0, 4));
    db.seasons = [
      { id: "season-peak", name: "Christmas & New Year peak", start: `${y}-12-20`, end: `${y + 1}-01-05`, adjustPct: 15, appliedAt: null },
      { id: "season-monsoon", name: "Monsoon saver", start: `${y + 1}-07-01`, end: `${y + 1}-09-15`, adjustPct: -10, appliedAt: null },
    ];
  }
  return db.seasons;
}

const typeById = (id) => db.roomTypes.find((t) => t.id === id);

/** True when the rate is more than APPROVAL_THRESHOLD below the type's base rate. */
export function needsApproval(typeId, rate) {
  const t = typeById(typeId);
  return Boolean(t && rate != null && rate < t.baseRate * (1 - APPROVAL_THRESHOLD));
}

// ---------------- Rate approvals ----------------
/** GET /admin/rates/approvals */
export async function listRateApprovals() {
  await delay(60);
  return clone(approvals()).sort((a, b) => (a.at < b.at ? 1 : -1));
}

/** POST /admin/rates/approvals — a manager asks the owner to approve an exceptional change. */
export async function requestRateApproval(change, reason, actor = "Manager") {
  await delay();
  const t = typeById(change.typeId);
  if (!t) throw new ApiError(404, "Room type not found");
  if (!change.dates?.length) throw new ApiError(422, "No dates", "Pick at least one date.");
  const req = {
    id: `apr-${Date.now().toString(36)}`,
    at: new Date().toISOString(),
    requestedBy: actor,
    status: "pending",
    reason: reason || "",
    typeName: t.name,
    baseRate: t.baseRate,
    change: clone(change),
  };
  approvals().unshift(req);
  commit({ actor, action: "rates.approval_requested", entity: change.typeId, detail: { id: req.id, rate: change.rate, from: change.dates[0], to: change.dates.at(-1) } });
  return clone(req);
}

/** POST /admin/rates/approvals/{id}/decision — owner approves (applies) or rejects. */
export async function decideRateApproval(id, approve, actor = "Owner") {
  const req = approvals().find((r) => r.id === id);
  if (!req) throw new ApiError(404, "Request not found");
  if (req.status !== "pending") throw new ApiError(409, "Already decided", "This request was already handled.");
  if (approve) await updateRates(req.change, actor);
  else await delay();
  req.status = approve ? "approved" : "rejected";
  req.decidedBy = actor;
  req.decidedAt = new Date().toISOString();
  commit({ actor, action: approve ? "rates.approved" : "rates.rejected", entity: req.change.typeId, detail: { id } });
  return clone(req);
}

// ---------------- Seasons ----------------
/** GET /admin/seasons */
export async function listSeasons() {
  await delay(60);
  return clone(seasons()).sort((a, b) => (a.start < b.start ? -1 : 1));
}

/** POST /admin/seasons | PUT /admin/seasons/{id} */
export async function saveSeason({ id, name, start, end, adjustPct }, actor = "Manager") {
  await delay();
  if (!name?.trim()) throw new ApiError(422, "Name required", "Give the season a name.");
  if (!start || !end || end < start) throw new ApiError(422, "Invalid dates", "The season must end on or after its start date.");
  if (diffDays(start, end) > 366) throw new ApiError(422, "Too long", "A season can be at most one year.");
  const pct = Number(adjustPct);
  if (!Number.isFinite(pct) || pct < -60 || pct > 200) throw new ApiError(422, "Invalid adjustment", "Use a percentage between -60 and 200.");
  const list = seasons();
  let s = id && list.find((x) => x.id === id);
  if (s) Object.assign(s, { name: name.trim(), start, end, adjustPct: pct });
  else {
    s = { id: `season-${Date.now().toString(36)}`, name: name.trim(), start, end, adjustPct: pct, appliedAt: null };
    list.push(s);
  }
  commit({ actor, action: "season.save", entity: s.id, detail: { name: s.name, start, end, adjustPct: pct } });
  return clone(s);
}

/** DELETE /admin/seasons/{id} */
export async function deleteSeason(id, actor = "Manager") {
  await delay();
  const list = seasons();
  const i = list.findIndex((x) => x.id === id);
  if (i < 0) throw new ApiError(404, "Season not found");
  const [s] = list.splice(i, 1);
  commit({ actor, action: "season.delete", entity: id, detail: { name: s.name } });
  return true;
}

/** Rates a season would set, per room type: [{ typeId, dates, rate }] grouped by base/weekend rate. */
export function seasonChanges(season) {
  const days = diffDays(season.start, season.end) + 1;
  const dates = dateRange(season.start, days).filter((d) => d >= db.today);
  const out = [];
  for (const t of db.roomTypes) {
    const groups = new Map();
    for (const d of dates) {
      const rate = Math.round((nightlyRate(t, d) * (1 + season.adjustPct / 100)) / 10000) * 10000; // nearest ₹100
      if (!groups.has(rate)) groups.set(rate, []);
      groups.get(rate).push(d);
    }
    for (const [rate, ds] of groups) out.push({ typeId: t.id, dates: ds, rate });
  }
  return out;
}

/** POST /admin/seasons/{id}/apply — writes the season's rates into the rate calendar. */
export async function applySeason(id, actor = "Manager") {
  const s = seasons().find((x) => x.id === id);
  if (!s) throw new ApiError(404, "Season not found");
  const changes = seasonChanges(s);
  if (!changes.length) throw new ApiError(422, "Season is in the past", "There are no future dates to update.");
  for (const c of changes) await updateRates(c, actor);
  s.appliedAt = new Date().toISOString();
  commit({ actor, action: "season.apply", entity: id, detail: { name: s.name, start: s.start, end: s.end } });
  return clone(s);
}
