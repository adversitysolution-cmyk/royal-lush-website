// In-memory store for the sample-data API. Mutations bump `version` so
// useApi() re-fetches. Replaced by real HTTP calls once backend/ exists.

import { createSeed } from "./seed";
import { overlaps } from "../../lib/dates";

const data = createSeed();

// Sample blocks must not collide with sample bookings.
data.bookings = data.bookings.filter(
  (b) => !data.blocks.some((k) => k.unitId === b.unitId && overlaps(b.checkIn, b.checkOut, k.start, k.end))
);

let version = 0;
const listeners = new Set();

export const db = data;

export function getVersion() {
  return version;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function commit(auditEntry) {
  if (auditEntry) data.audit.unshift({ at: new Date().toISOString(), ...auditEntry });
  version++;
  listeners.forEach((fn) => fn());
}

/** Simulated network latency so loading states are exercised. */
export const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));

export class ApiError extends Error {
  constructor(status, title, detail) {
    super(detail || title);
    this.status = status;
    this.title = title;
    this.detail = detail;
  }
}
