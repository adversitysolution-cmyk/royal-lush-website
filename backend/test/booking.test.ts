import assert from "node:assert/strict";
import test from "node:test";
import { compatibleRoom, nightlyBreakdown, priceTotal, validateStay, type Candidate } from "../src/modules/booking/rules.ts";

const now = new Date("2027-01-01T19:00:00.000Z");
const stay = { checkIn: "2027-01-02", checkOut: "2027-01-04", adults: 2, children: 0, roomType: "suite-room" };

test("stay dates follow the property timezone and exclude checkout night", () => {
  const parsed = validateStay(stay, now);
  assert.equal(parsed.nights, 2);
  assert.deepEqual(nightlyBreakdown(parsed.checkIn, [150010, 175090]).map(({ date }) => date), ["2027-01-02", "2027-01-03"]);
  assert.equal(priceTotal([150010, 175090]).amount, 325100);
  assert.throws(() => validateStay({ ...stay, checkIn: "2027-01-01" }, now));
  assert.throws(() => validateStay({ ...stay, checkIn: "2027-02-30" }, now));
  assert.throws(() => validateStay({ ...stay, checkOut: stay.checkIn }, now));
  assert.throws(() => validateStay({ ...stay, roomType: "../staff" }, now));
});

test("a room must have capacity and an explicit nightly rate on every night", () => {
  const candidate = { units_available: 1, min_nights: 2, max_nights: 4, nightly_prices: [1, 2] } as Candidate;
  assert.equal(compatibleRoom(candidate, 2), true);
  assert.equal(compatibleRoom({ ...candidate, nightly_prices: [1] }, 2), false);
  assert.equal(compatibleRoom({ ...candidate, min_nights: 3 }, 2), false);
  assert.equal(compatibleRoom({ ...candidate, units_available: 0 }, 2), false);
});
