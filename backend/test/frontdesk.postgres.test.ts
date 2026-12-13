import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import pg from "pg";
import { buildApp } from "../src/app.ts";
import { createCatalogue } from "../src/modules/rooms/catalogue.ts";
import { createFrontDeskStore } from "../src/modules/frontdesk/store.ts";

const database = process.env.TEST_DATABASE_URL;
const origin = "https://staff.example.test";
const MIGRATIONS = [
  "0001_catalogue.sql", "0002_staff_auth.sql", "0003_staff_mfa.sql", "0004_room_booking.sql",
  "0005_staff_room_confirmation.sql", "0006_room_confirmation_email.sql",
  "0007_pool.sql", "0008_events.sql", "0009_ops_audit_payments.sql", "0010_front_desk.sql",
];

const roles = { owner: randomUUID(), reception: randomUUID(), accounts: randomUUID() };

test("front desk check-in, check-out and housekeeping hold on PostgreSQL", {
  skip: !database && "set TEST_DATABASE_URL to a disposable PostgreSQL database",
}, async () => {
  const schema = `rl_frontdesk_${randomUUID().replaceAll("-", "")}`;
  const control = new pg.Pool({ connectionString: database, max: 1 });
  const db = new pg.Pool({ connectionString: database, options: `-c search_path=${schema}`, max: 4 });
  const users = Object.fromEntries(Object.entries(roles).map(([role, id]) => [role, { id, role, name: `${role} user`, email: `${role}@example.test` }]));
  const app = buildApp(createCatalogue(db), undefined, undefined, undefined, {
    origin,
    currentUser: async (request) => {
      const key = request.headers["x-test-role"];
      return typeof key === "string" && users[key] ? (users[key] as never) : null;
    },
    store: createFrontDeskStore(db),
  });
  const as = (role: string) => ({ "x-test-role": role, origin });

  try {
    await control.query(`CREATE SCHEMA ${schema}`);
    for (const file of MIGRATIONS) {
      await db.query(await readFile(new URL(`../src/db/migrations/${file}`, import.meta.url), "utf8"));
    }
    for (const [role, id] of Object.entries(roles)) {
      await db.query("INSERT INTO staff_users (id, email, name, role, password_hash) VALUES ($1,$2,$3,$4,'fixture')", [id, `${role}@example.test`, `${role} user`, role]);
    }
    const { rows: [today] } = await db.query<{ d: string }>("SELECT to_char((now() AT TIME ZONE 'Asia/Kolkata')::date,'YYYY-MM-DD') AS d");
    const day = (offset: number) => db.query<{ d: string }>("SELECT to_char($1::date + $2::int, 'YYYY-MM-DD') AS d", [today.d, offset]).then((r) => r.rows[0].d);

    const { rows: [type] } = await db.query<{ id: string }>(`
      INSERT INTO room_types (slug, name, max_adults, max_children, from_price_paise, cover_image_url, is_active)
      VALUES ('fixture-suite', 'Fixture Suite', 2, 1, 450000, 'https://example.test/suite.webp', true) RETURNING id
    `);
    const { rows: [unit] } = await db.query<{ id: string }>(
      "INSERT INTO room_units (room_type_id, code, floor, status) VALUES ($1, 'S101', '1', 'active') RETURNING id", [type.id],
    );
    await db.query("INSERT INTO room_checkout_rules VALUES ($1, 3, 1, 15, true)", [type.id]);

    async function hold(reference: string, checkIn: number, checkOut: number, roomId: string) {
      const quoteId = randomUUID();
      const from = await day(checkIn);
      const to = await day(checkOut);
      const nights = checkOut - checkIn;
      await db.query(`
        INSERT INTO room_quotes (id, room_type_id, check_in, check_out, adults, children, nightly_prices, expires_at)
        VALUES ($1, $2, $3, $4, 2, 0, $5, now() + interval '1 day')
      `, [quoteId, type.id, from, to, Array(nights).fill(450000)]);
      const response = {
        reference, domain: "room", status: "confirmed",
        guest: { name: "Asha Rao", email: "asha@example.test", phone: "+91 98765 43210" },
        total: { amount: 450000 * nights, currency: "INR", formatted: `₹${(450000 * nights) / 100}` },
        amountDue: { amount: 450000 * nights, currency: "INR", formatted: `₹${(450000 * nights) / 100}` },
      };
      await db.query(`
        INSERT INTO room_holds (reference, quote_id, idempotency_hash, request_hash, response, expires_at, confirmed_at, confirmed_by)
        VALUES ($1, $2, $3, $3, $4, now() + interval '1 day', now(), $5)
      `, [reference, quoteId, reference, JSON.stringify(response), roles.reception]);
      for (let n = checkIn; n < checkOut; n++) {
        await db.query("INSERT INTO room_stay_nights (room_unit_id, stay_date, hold_reference) VALUES ($1, $2::date + 0, $3) ON CONFLICT DO NOTHING",
          [roomId, await day(n), reference]);
      }
    }

    const today1 = "RL-" + "A".repeat(24);
    const future = "RL-" + "B".repeat(24);
    await hold(today1, 0, 2, unit.id);
    await hold(future, 5, 7, unit.id);

    // Access rules
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/frontdesk" })).statusCode, 401);
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/frontdesk", headers: as("accounts") })).statusCode, 403);
    assert.equal((await app.inject({ method: "POST", url: `/api/v1/frontdesk/stays/${today1}/check-in`, headers: { "x-test-role": "reception" } })).statusCode, 403);

    // Board: arrival today, future stay is not an arrival yet
    const board = await app.inject({ method: "GET", url: "/api/v1/frontdesk", headers: as("reception") });
    assert.equal(board.statusCode, 200);
    assert.equal(board.headers["cache-control"], "no-store");
    const body = board.json();
    assert.deepEqual(body.arrivals.map((s: { reference: string }) => s.reference), [today1]);
    assert.equal(body.arrivals[0].guest.name, "Asha Rao");
    assert.equal(body.arrivals[0].roomCode, "S101");
    assert.equal(body.rooms[0].housekeeping, "clean");

    // Future stay cannot be checked in early
    const early = await app.inject({ method: "POST", url: `/api/v1/frontdesk/stays/${future}/check-in`, headers: as("reception") });
    assert.equal(early.statusCode, 409);

    // Check-in on arrival date
    const checkIn = await app.inject({ method: "POST", url: `/api/v1/frontdesk/stays/${today1}/check-in`, headers: as("reception") });
    assert.equal(checkIn.statusCode, 200);
    assert.ok(checkIn.json().checkedInAt);
    const again = await app.inject({ method: "POST", url: `/api/v1/frontdesk/stays/${today1}/check-in`, headers: as("reception") });
    assert.equal(again.statusCode, 409);

    const inHouse = (await app.inject({ method: "GET", url: "/api/v1/frontdesk", headers: as("reception") })).json();
    assert.deepEqual(inHouse.inHouse.map((s: { reference: string }) => s.reference), [today1]);
    assert.equal(inHouse.rooms[0].occupiedBy, today1);
    assert.equal(inHouse.arrivals.length, 0);

    // Check-out makes the room dirty and blocks a new check-in until it is cleaned
    const checkOut = await app.inject({ method: "POST", url: `/api/v1/frontdesk/stays/${today1}/check-out`, headers: as("reception") });
    assert.equal(checkOut.statusCode, 200);
    assert.ok(checkOut.json().checkedOutAt);
    assert.equal((await app.inject({ method: "POST", url: `/api/v1/frontdesk/stays/${today1}/check-out`, headers: as("reception") })).statusCode, 409);

    const dirty = (await app.inject({ method: "GET", url: "/api/v1/frontdesk", headers: as("reception") })).json();
    assert.equal(dirty.rooms[0].housekeeping, "dirty");

    const cleanRoom = await app.inject({ method: "POST", url: "/api/v1/frontdesk/rooms/S101/housekeeping", headers: as("reception"), payload: { status: "clean" } });
    assert.equal(cleanRoom.statusCode, 200);
    assert.equal(cleanRoom.json().housekeeping, "clean");
    const badStatus = await app.inject({ method: "POST", url: "/api/v1/frontdesk/rooms/S101/housekeeping", headers: as("reception"), payload: { status: "occupied" } });
    assert.equal(badStatus.statusCode, 400);
    assert.equal((await app.inject({ method: "POST", url: "/api/v1/frontdesk/rooms/NOPE/housekeeping", headers: as("reception"), payload: { status: "clean" } })).statusCode, 404);

    // Dirty room refuses check-in
    await db.query("UPDATE room_units SET housekeeping = 'dirty' WHERE code = 'S101'");
    await db.query("UPDATE room_holds SET checked_in_at = NULL, checked_in_by = NULL, checked_out_at = NULL, checked_out_by = NULL WHERE reference = $1", [today1]);
    const blocked = await app.inject({ method: "POST", url: `/api/v1/frontdesk/stays/${today1}/check-in`, headers: as("reception") });
    assert.equal(blocked.statusCode, 409);
    assert.equal(blocked.json().title, "Room is not ready");

    // Maintenance blocks check-in
    await db.query("UPDATE room_units SET housekeeping = 'clean', status = 'maintenance' WHERE code = 'S101'");
    assert.equal((await app.inject({ method: "POST", url: `/api/v1/frontdesk/stays/${today1}/check-in`, headers: as("reception") })).json().title, "Room is under maintenance");

    // Audit trail records the actions
    const { rows } = await db.query("SELECT action FROM staff_audit_log ORDER BY id");
    assert.ok(rows.some((r) => r.action === "stay.check_in"));
    assert.ok(rows.some((r) => r.action === "stay.check_out"));
    assert.ok(rows.some((r) => r.action === "room.housekeeping"));
  } finally {
    await app.close();
    await db.end();
    await control.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await control.end();
  }
});
