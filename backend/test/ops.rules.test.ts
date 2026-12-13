import assert from "node:assert/strict";
import test from "node:test";
import {
  OpsError, addDays, assertEventTransition, assertPayment, assertPoolTransition, canCollectPayments, canEnquireEvents,
  canManageEvents, canManagePool, canViewOps, checkSlotCapacity, eventPricing, inclusiveDays, poolPriceTotal,
  referenceFrom, validateHeadcount,
} from "../src/modules/ops/rules.ts";

const expectError = (fn: () => unknown, status: number) => {
  assert.throws(fn, (error: unknown) => error instanceof OpsError && error.statusCode === status);
};

test("day passes are priced per adult and per child", () => {
  const product = { kind: "day_pass" as const, adult_price_paise: 50_000, child_price_paise: 40_000, flat_price_paise: null };
  assert.equal(poolPriceTotal(product, { kind: "day_pass", adults: 2, children: 1, partyGuests: null }), 140_000);
});

test("pool parties are a flat price regardless of headcount", () => {
  const party = { kind: "party" as const, adult_price_paise: null, child_price_paise: null, flat_price_paise: 2_500_000 };
  assert.equal(poolPriceTotal(party, { kind: "party", adults: 0, children: 0, partyGuests: 18 }), 2_500_000);
});

test("a slot can't take more people than its capacity", () => {
  expectError(() => validateHeadcount({ kind: "day_pass", adults: 20, children: 6, partyGuests: null }, 25), 409);
  validateHeadcount({ kind: "day_pass", adults: 20, children: 5, partyGuests: null }, 25);
});

test("day passes need at least one guest and parties need a size", () => {
  expectError(() => validateHeadcount({ kind: "day_pass", adults: 0, children: 0, partyGuests: null }, 25), 422);
  expectError(() => validateHeadcount({ kind: "party", adults: 0, children: 0, partyGuests: null }, 25), 422);
});

test("remaining places are counted against held passes", () => {
  const held = [{ kind: "day_pass" as const, headcount: 22 }];
  checkSlotCapacity(25, held, { kind: "day_pass", adults: 3, children: 0, partyGuests: null, headcount: 3 });
  expectError(() => checkSlotCapacity(25, held, { kind: "day_pass", adults: 4, children: 0, partyGuests: null, headcount: 4 }), 409);
});

test("a party takes the whole slot and blocks day passes", () => {
  const party = [{ kind: "party" as const, headcount: 18 }];
  expectError(() => checkSlotCapacity(25, party, { kind: "day_pass", adults: 1, children: 0, partyGuests: null, headcount: 1 }), 409);
  expectError(() => checkSlotCapacity(25, [{ kind: "day_pass", headcount: 2 }], { kind: "party", adults: 0, children: 0, partyGuests: 10, headcount: 10 }), 409);
  checkSlotCapacity(25, [], { kind: "party", adults: 0, children: 0, partyGuests: 10, headcount: 10 });
});

test("multi-day events use the multi-day rate and round the deposit", () => {
  const wedding = { price_per_day_paise: 3_500_000, multi_day_price_per_day_paise: 3_000_000, min_days: 1, max_days: 3, deposit_percent: 25 };
  assert.deepEqual(eventPricing(wedding, 1), { total: 3_500_000, deposit: 875_000, perDay: 3_500_000 });
  assert.deepEqual(eventPricing(wedding, 2), { total: 6_000_000, deposit: 1_500_000, perDay: 3_000_000 });
  expectError(() => eventPricing(wedding, 4), 422);
});

test("event dates are inclusive", () => {
  assert.equal(inclusiveDays("2027-01-10", "2027-01-10"), 1);
  assert.equal(inclusiveDays("2027-01-10", "2027-01-12"), 3);
  assert.equal(addDays("2027-02-28", 1), "2027-03-01");
});

test("status moves follow the agreed order", () => {
  assertEventTransition("enquiry", "tentative");
  assertEventTransition("tentative", "confirmed");
  expectError(() => assertEventTransition("enquiry", "completed"), 409);
  expectError(() => assertEventTransition("completed", "confirmed"), 409);
  assertPoolTransition("confirmed", "no_show");
  expectError(() => assertPoolTransition("completed", "confirmed"), 409);
});

test("payments can't exceed what is still due", () => {
  assertPayment(100_000, 300_000, 200_000);
  expectError(() => assertPayment(100_001, 300_000, 200_000), 409);
  expectError(() => assertPayment(0, 300_000, 0), 422);
  expectError(() => assertPayment(1.5, 300_000, 0), 422);
});

test("permissions match the staff role matrix", () => {
  assert.equal(canViewOps("accounts"), true);
  assert.equal(canManagePool("accounts"), false);
  assert.equal(canManagePool("reception"), true);
  assert.equal(canManageEvents("reception"), false);
  assert.equal(canEnquireEvents("reception"), true);
  assert.equal(canCollectPayments("manager"), false);
  assert.equal(canCollectPayments("accounts"), true);
  assert.equal(canViewOps("content_editor"), false);
});

test("references use an unambiguous alphabet", () => {
  const ref = referenceFrom(() => 0.999999, "PP");
  assert.match(ref, /^PP-[0-9A-HJ-NP-Z]{6}$/);
  assert.equal(ref.includes("I") || ref.includes("O"), false);
});
