import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import pg from "pg";
import { buildApp } from "../src/app.ts";
import { createCatalogue } from "../src/modules/rooms/catalogue.ts";
import { createFrontDeskStore } from "../src/modules/frontdesk/store.ts";

const database = process.env.TEST_DATABASE_URL;
const MIGRATIONS = [
  "0001_catalogue.sql", "0002_staff_auth.sql", "0003_staff_mfa.sql", "0004_room_booking.sql",
  "0005_staff_room_confirmation.sql", "0006_room_confirmation_email.sql",
  "0007_pool.sql", "0008_events.sql", "0009_ops_audit_payments.sql", "0010_front_desk.sql",
  "0011_cms_content.sql", "0012_enquiries.sql",
];
const roles = { owner: randomUUID(), manager: randomUUID(), reception: randomUUID() };

test("owner dashboard counts rooms, bookings and trend, and only owners and managers see it", {
  skip: !database && "set TEST_DATABASE_URL to a disposable PostgreSQL database",
}, async () => {
  const schema = `rl_dash_${randomUUID().replaceAll("-", "")}`;
  const control = new pg.Pool({ connectionString: database, max: 1 });
  const db = new pg.Pool({ connectionString: database, options: `-c search_path=${schema}`, max: 4 });
  const users = Object.fromEntries(Object.entries(roles).map(([role, id]) => [role, { id, role, name: role, email: `${role}@example.test` }]));
  const app = buildApp(createCatalogue(db), undefined, undefined, undefined, undefined, undefined, undefined, {
    currentUser: async (request) => {
      const key = request.headers["x-test-role"];
      return typeof key === "string" && users[key] ? (users[key] as never) : null;
    },
    db,
    frontDesk: createFrontDeskStore(db),
  });
  try {
    await control.query(`CREATE SCHEMA ${schema}`);
    for (const file of MIGRATIONS) await db.query(await readFile(new URL(`../src/db/migrations/${file}`, import.meta.url), "utf8"));
    for (const [role, id] of Object.entries(roles)) {
      await db.query("INSERT INTO staff_users (id, email, name, role, password_hash) VALUES ($1,$2,$3,$4,'fixture')", [id, `${role}@example.test`, role, role]);
    }
    const { rows: [type] } = await db.query<{ id: string }>(`
      INSERT INTO room_types (slug, name, max_adults, max_children, from_price_paise, cover_image_url, is_active, sort_order)
      VALUES ('suite-room', 'Suite Room', 2, 1, 450000, 'https://example.test/s.webp', true, 1) RETURNING id`);
    await db.query("INSERT INTO room_checkout_rules VALUES ($1, 3, 1, 15, true)", [type.id]);
    await db.query(`INSERT INTO room_units (room_type_id, code, status) VALUES ($1,'S101','active'), ($1,'S102','active'), ($1,'S103','maintenance')`, [type.id]);
    const { rows: [today] } = await db.query<{ d: string }>("SELECT to_char((now() AT TIME ZONE 'Asia/Kolkata')::date,'YYYY-MM-DD') d");
    const { rows: [unit] } = await db.query<{ id: string }>("SELECT id FROM room_units WHERE code = 'S101'");
    // One confirmed booking for tonight in S101
    await db.query(`
      INSERT INTO room_quotes (id, room_type_id, check_in, check_out, adults, children, nightly_prices, expires_at)
      VALUES ($1, $2, $3::date, $3::date + 1, 2, 0, ARRAY[450000], now() + interval '1 day')`, [randomUUID(), type.id, today.d]);
    const { rows: [quote] } = await db.query<{ id: string }>("SELECT id FROM room_quotes LIMIT 1");
    await db.query(`
      INSERT INTO room_holds (reference, quote_id, idempotency_hash, request_hash, response, expires_at, confirmed_at, confirmed_by)
      VALUES ('RL-' || repeat('D', 24), $1, 'd1', 'd1', '{"guest":{"name":"Asha","email":"a@example.test","phone":"+91 98765 43210"},"total":{"amount":450000,"currency":"INR","formatted":"₹4,500"},"amountDue":{"amount":450000,"currency":"INR","formatted":"₹4,500"}}', now() + interval '1 day', now(), $2)`,
      [quote.id, roles.reception]);
    await db.query("INSERT INTO room_stay_nights (room_unit_id, stay_date, hold_reference) VALUES ($1, $2::date, 'RL-' || repeat('D', 24))", [unit.id, today.d]);

    assert.equal((await app.inject({ method: "GET", url: "/api/v1/admin/dashboard/owner" })).statusCode, 401);
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/admin/dashboard/owner", headers: { "x-test-role": "reception" } })).statusCode, 403);

    const res = await app.inject({ method: "GET", url: "/api/v1/admin/dashboard/owner", headers: { "x-test-role": "owner" } });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.totals.rooms, 3);
    assert.equal(body.totals.maintenance, 1);
    assert.equal(body.totals.active, 2);
    assert.equal(body.totals.booked, 1);
    assert.equal(body.totals.occupancyPercent, 50);
    assert.equal(body.totals.arrivals, 1);
    assert.equal(body.trend.length, 7);
    assert.equal(body.trend[6].occupancyPercent, 50);
    assert.equal(body.roomTypes[0].available, 1);
    assert.equal(body.arrivals[0].guest.name, "Asha");
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/admin/dashboard/owner", headers: { "x-test-role": "manager" } })).statusCode, 200);
  } finally {
    await app.close();
    await db.end();
    await control.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await control.end();
  }
});
