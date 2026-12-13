import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import pg from "pg";
import { buildApp } from "../src/app.ts";
import { createEventStore } from "../src/modules/ops/events.ts";
import { createPoolStore } from "../src/modules/ops/pool.ts";
import { createCatalogue } from "../src/modules/rooms/catalogue.ts";

const database = process.env.TEST_DATABASE_URL;
const origin = "https://staff.example.test";
const MIGRATIONS = [
  "0001_catalogue.sql", "0002_staff_auth.sql", "0003_staff_mfa.sql", "0004_room_booking.sql",
  "0005_staff_room_confirmation.sql", "0006_room_confirmation_email.sql",
  "0007_pool.sql", "0008_events.sql", "0009_ops_audit_payments.sql",
];

const roleIds: Record<string, string> = {
  owner: randomUUID(), manager: randomUUID(), reception: randomUUID(), accounts: randomUUID(),
};

function isoDay(offset: number) {
  const d = new Date(Date.now() + offset * 86_400_000);
  return d.toISOString().slice(0, 10);
}

test("pool capacity, events, venue clashes, roles and payments hold on PostgreSQL", {
  skip: !database && "set TEST_DATABASE_URL to a disposable PostgreSQL database",
}, async () => {
  const schema = `rl_ops_${randomUUID().replaceAll("-", "")}`;
  const control = new pg.Pool({ connectionString: database, max: 1 });
  const db = new pg.Pool({ connectionString: database, options: `-c search_path=${schema}`, max: 6 });
  const users = Object.fromEntries(Object.entries(roleIds).map(([role, id]) => [role, { id, role, name: `${role} user`, email: `${role}@example.test` }]));
  const app = buildApp(createCatalogue(db), undefined, undefined, {
    origin,
    currentUser: async (request) => {
      const key = request.headers["x-test-role"];
      return typeof key === "string" && users[key] ? (users[key] as never) : null;
    },
    pool: createPoolStore(db),
    events: createEventStore(db),
  });

  try {
    await control.query(`CREATE SCHEMA ${schema}`);
    for (const file of MIGRATIONS) {
      await db.query(await readFile(new URL(`../src/db/migrations/${file}`, import.meta.url), "utf8"));
    }
    for (const [role, id] of Object.entries(roleIds)) {
      await db.query("INSERT INTO staff_users (id, email, name, role, password_hash) VALUES ($1,$2,$3,$4,'fixture')", [id, `${role}@example.test`, `${role} user`, role]);
    }
    await db.query(`
      INSERT INTO pool_products (slug, kind, name, adult_price_paise, child_price_paise, child_max_age, is_active)
      VALUES ('daily-swimming', 'day_pass', 'Daily Swimming', 50000, 40000, 10, true);
      INSERT INTO pool_products (slug, kind, name, flat_price_paise, is_active)
      VALUES ('pool-party', 'party', 'Pool Party', 2500000, true);
      INSERT INTO pool_slots (slug, label, starts_at, ends_at, capacity, sort_order, is_active) VALUES
        ('morning', '9–11 AM', '09:00', '11:00', 25, 1, true),
        ('late-morning', '11–1 PM', '11:00', '13:00', 25, 2, true),
        ('afternoon', '2–4 PM', '14:00', '16:00', 25, 3, true),
        ('evening', '4–6 PM', '16:00', '18:00', 25, 4, true);
      INSERT INTO event_venues (slug, name, capacity, is_active) VALUES ('lawn', 'Main Lawn', 800, true), ('terrace', 'Garden Terrace', 250, true);
      INSERT INTO event_packages (slug, name, price_per_day_paise, multi_day_price_per_day_paise, min_days, max_days, deposit_percent, inclusions, is_active)
      VALUES ('wedding', 'Wedding Venue Package', 3500000, 3000000, 1, 3, 25, '{"15 rooms","Banquet hall"}', true),
             ('celebration', 'Celebration', 6000000, NULL, 1, 1, 25, '{"Poolside"}', true);
    `);

    const day = isoDay(3);
    const call = (role: string, method: "GET" | "POST" | "PATCH", url: string, payload?: unknown) =>
      app.inject({
        method, url, payload: payload as never,
        headers: { "x-test-role": role, ...(method === "GET" ? {} : { origin }) },
      });

    // ---------- Pool ----------
    const guest = { name: "Aarav Mehta", email: "aarav@example.test", phone: "+919153989089" };
    const first = await call("reception", "POST", "/api/v1/admin/pool/reservations", {
      productSlug: "daily-swimming", slotSlug: "morning", visitDate: day, adults: 2, children: 1, guest,
      payment: { amount: 70_000, method: "upi" },
    });
    assert.equal(first.statusCode, 201, first.body);
    assert.equal(first.json().total.amount, 140_000);
    assert.equal(first.json().due.amount, 70_000);

    const filled = await call("reception", "POST", "/api/v1/admin/pool/reservations", {
      productSlug: "daily-swimming", slotSlug: "morning", visitDate: day, adults: 22, children: 0, guest,
    });
    assert.equal(filled.statusCode, 201, filled.body);

    const overflow = await call("reception", "POST", "/api/v1/admin/pool/reservations", {
      productSlug: "daily-swimming", slotSlug: "morning", visitDate: day, adults: 1, children: 0, guest,
    });
    assert.equal(overflow.statusCode, 409);
    assert.equal(overflow.json().title, "Not enough places");

    const grid = await call("manager", "GET", `/api/v1/admin/pool?from=${day}&days=1`);
    assert.equal(grid.statusCode, 200);
    const morning = grid.json().cells[0].slots.find((s: { slotSlug: string }) => s.slotSlug === "morning");
    assert.equal(morning.booked, 25);
    assert.equal(morning.remaining, 0);

    // Concurrency: two last-place requests race; exactly one may win.
    const race = await Promise.all([
      call("reception", "POST", "/api/v1/admin/pool/reservations", { productSlug: "daily-swimming", slotSlug: "evening", visitDate: day, adults: 25, children: 0, guest }),
      call("reception", "POST", "/api/v1/admin/pool/reservations", { productSlug: "daily-swimming", slotSlug: "evening", visitDate: day, adults: 25, children: 0, guest }),
    ]);
    assert.deepEqual(race.map((r) => r.statusCode).sort(), [201, 409]);

    // A party needs an empty slot; day passes can't join a party.
    const party = await call("manager", "POST", "/api/v1/admin/pool/reservations", {
      productSlug: "pool-party", slotSlug: "afternoon", visitDate: day, partyGuests: 20, guest,
    });
    assert.equal(party.statusCode, 201, party.body);
    const blocked = await call("reception", "POST", "/api/v1/admin/pool/reservations", {
      productSlug: "daily-swimming", slotSlug: "afternoon", visitDate: day, adults: 1, children: 0, guest,
    });
    assert.equal(blocked.statusCode, 409);
    assert.equal(blocked.json().title, "Slot reserved");
    const notEmpty = await call("manager", "POST", "/api/v1/admin/pool/reservations", {
      productSlug: "pool-party", slotSlug: "morning", visitDate: day, partyGuests: 5, guest,
    });
    assert.equal(notEmpty.statusCode, 409);

    // Moving a booking re-checks the destination; a cancellation frees its places.
    const moved = await call("reception", "PATCH", `/api/v1/admin/pool/reservations/${first.json().reference}`, { slotSlug: "late-morning" });
    assert.equal(moved.statusCode, 200, moved.body);
    assert.equal(moved.json().slotSlug, "late-morning");
    const cancelled = await call("manager", "PATCH", `/api/v1/admin/pool/reservations/${filled.json().reference}`, { status: "cancelled" });
    assert.equal(cancelled.statusCode, 200);
    const refill = await call("reception", "POST", "/api/v1/admin/pool/reservations", {
      productSlug: "daily-swimming", slotSlug: "morning", visitDate: day, adults: 22, children: 0, guest,
    });
    assert.equal(refill.statusCode, 201, refill.body);

    // Roles and payments.
    assert.equal((await call("accounts", "POST", "/api/v1/admin/pool/reservations", { productSlug: "daily-swimming", slotSlug: "late-morning", visitDate: day, adults: 1, children: 0, guest })).statusCode, 403);
    const paid = await call("accounts", "POST", `/api/v1/admin/pool/reservations/${first.json().reference}/payments`, { amount: 70_000, method: "cash" });
    assert.equal(paid.statusCode, 200, paid.body);
    assert.equal(paid.json().due.amount, 0);
    const overpaid = await call("accounts", "POST", `/api/v1/admin/pool/reservations/${first.json().reference}/payments`, { amount: 1, method: "cash" });
    assert.equal(overpaid.statusCode, 409);
    assert.equal((await call("manager", "POST", `/api/v1/admin/pool/reservations/${first.json().reference}/payments`, { amount: 1, method: "cash" })).statusCode, 403);

    // Origin and sign-in checks.
    const noOrigin = await app.inject({ method: "POST", url: "/api/v1/admin/pool/reservations", headers: { "x-test-role": "reception" }, payload: {} });
    assert.equal(noOrigin.statusCode, 403);
    const anonymous = await app.inject({ method: "GET", url: `/api/v1/admin/pool?from=${day}&days=1` });
    assert.equal(anonymous.statusCode, 401);

    // ---------- Events ----------
    const from = isoDay(10);
    const to = isoDay(11);
    const contact = { name: "Rohit Mehta", email: "rohit@example.test", phone: "+919153989090" };
    const wedding = await call("manager", "POST", "/api/v1/admin/events", {
      title: "Mehta Wedding", eventType: "wedding", packageSlug: "wedding", venueSlug: "lawn",
      startDate: from, endDate: to, guestCount: 300, status: "tentative", client: contact,
    });
    assert.equal(wedding.statusCode, 201, wedding.body);
    assert.equal(wedding.json().total.amount, 6_000_000, "two days use the multi-day rate");

    assert.equal((await call("reception", "POST", "/api/v1/admin/events", {
      title: "Hold", eventType: "wedding", packageSlug: "wedding", venueSlug: "terrace", startDate: from, endDate: from,
      guestCount: 50, status: "tentative", client: contact,
    })).statusCode, 403, "reception can't hold a venue");

    const enquiry = await call("reception", "POST", "/api/v1/admin/events", {
      title: "Sangeet enquiry", eventType: "sangeet", packageSlug: "wedding", venueSlug: "lawn",
      startDate: to, endDate: isoDay(12), guestCount: 200, status: "enquiry", client: contact,
    });
    assert.equal(enquiry.statusCode, 201, "enquiries don't hold the venue");

    const clash = await call("manager", "POST", "/api/v1/admin/events", {
      title: "Second hold", eventType: "corporate", packageSlug: "celebration", venueSlug: "lawn",
      startDate: to, endDate: to, guestCount: 100, status: "tentative", client: contact,
    });
    assert.equal(clash.statusCode, 409);
    assert.equal(clash.json().title, "Venue already booked");

    const promote = await call("manager", "PATCH", `/api/v1/admin/events/${enquiry.json().reference}`, { status: "tentative" });
    assert.equal(promote.statusCode, 409, "moving the enquiry into the same days is refused");

    const raceDay = isoDay(20);
    const duel = await Promise.all([
      call("manager", "POST", "/api/v1/admin/events", { title: "A", eventType: "birthday", packageSlug: "celebration", venueSlug: "terrace", startDate: raceDay, endDate: raceDay, guestCount: 40, status: "tentative", client: contact }),
      call("manager", "POST", "/api/v1/admin/events", { title: "B", eventType: "birthday", packageSlug: "celebration", venueSlug: "terrace", startDate: raceDay, endDate: raceDay, guestCount: 40, status: "tentative", client: contact }),
    ]);
    assert.deepEqual(duel.map((r) => r.statusCode).sort(), [201, 409]);

    const tooBig = await call("manager", "POST", "/api/v1/admin/events", {
      title: "Too big", eventType: "wedding", packageSlug: "wedding", venueSlug: "terrace", startDate: isoDay(30), endDate: isoDay(30),
      guestCount: 400, status: "enquiry", client: contact,
    });
    assert.equal(tooBig.statusCode, 409);
    assert.equal(tooBig.json().title, "Venue too small");

    const tooLong = await call("manager", "POST", "/api/v1/admin/events", {
      title: "Too long", eventType: "birthday", packageSlug: "celebration", venueSlug: "lawn",
      startDate: isoDay(30), endDate: isoDay(31), guestCount: 40, status: "enquiry", client: contact,
    });
    assert.equal(tooLong.statusCode, 422);

    const confirmed = await call("manager", "PATCH", `/api/v1/admin/events/${wedding.json().reference}`, { status: "confirmed" });
    assert.equal(confirmed.statusCode, 200, confirmed.body);
    const illegal = await call("manager", "PATCH", `/api/v1/admin/events/${wedding.json().reference}`, { status: "enquiry" });
    assert.equal(illegal.statusCode, 409);

    const deposit = await call("accounts", "POST", `/api/v1/admin/events/${wedding.json().reference}/payments`, { amount: 1_500_000, method: "bank_transfer" });
    assert.equal(deposit.statusCode, 200, deposit.body);
    const tooMuch = await call("accounts", "POST", `/api/v1/admin/events/${wedding.json().reference}/payments`, { amount: 5_000_000, method: "bank_transfer" });
    assert.equal(tooMuch.statusCode, 409);
    const shrink = await call("manager", "PATCH", `/api/v1/admin/events/${wedding.json().reference}`, { endDate: from });
    assert.equal(shrink.statusCode, 200, shrink.body);
    assert.equal(shrink.json().total.amount, 3_500_000, "one day re-prices to the single-day rate");

    const listed = await call("owner", "GET", `/api/v1/admin/events?from=${from}&to=${to}&venue=lawn`);
    assert.equal(listed.statusCode, 200);
    assert.ok(listed.json().data.some((e: { title: string }) => e.title === "Mehta Wedding"));

    const audits = await db.query<{ count: string }>("SELECT count(*) FROM staff_audit_log");
    assert.ok(Number(audits.rows[0].count) > 10, "changes are audited");
  } finally {
    await app.close();
    await control.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await db.end();
    await control.end();
  }
});
