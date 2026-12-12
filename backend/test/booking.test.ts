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

test("staff calendar bounds the date range and groups adjacent nights without guest data", async () => {
  const { createRoomCalendar } = await import("../src/modules/booking/calendar.ts");
  let queries = 0;
  const common = { unit_code: "A101", room_type: "Suite", unit_status: "active" };
  const db = {
    async query(sql: string, params: string[]) {
      queries++;
      assert.deepEqual(params, ["2027-01-01", "2027-01-08"]);
      assert.match(sql, /n\.expires_at IS NULL OR n\.expires_at > CURRENT_TIMESTAMP/);
      assert.doesNotMatch(sql, /\broom_holds\b|\bguest\b/);
      return { rows: [
        { ...common, from_date: "2027-01-02", to_date: "2027-01-03", reference: "RL-TEST" },
        { ...common, from_date: "2027-01-03", to_date: "2027-01-04", reference: "RL-TEST" },
        { ...common, from_date: "2027-01-06", to_date: "2027-01-07", reference: null },
        { ...common, unit_code: "A102", unit_status: "maintenance", from_date: null, to_date: null, reference: null },
      ] };
    },
  } as unknown as Parameters<typeof createRoomCalendar>[0];

  const calendar = createRoomCalendar(db);
  await assert.rejects(() => calendar("2027-01-01", "2027-02-02"));
  await assert.rejects(() => calendar("2027-02-30", "2027-03-02"));
  assert.equal(queries, 0);
  assert.deepEqual(await calendar("2027-01-01", "2027-01-08"), {
    rooms: [
      { unitCode: "A101", roomType: "Suite", status: "active", entries: [
        { from: "2027-01-02", to: "2027-01-04", kind: "hold", reference: "RL-TEST" },
        { from: "2027-01-06", to: "2027-01-07", kind: "blocked", reference: null },
      ] },
      { unitCode: "A102", roomType: "Suite", status: "maintenance", entries: [] },
    ],
  });
});
