import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import pg from "pg";
import { buildApp } from "../src/app.ts";
import { createCatalogue } from "../src/modules/rooms/catalogue.ts";
import { createEnquiryStore } from "../src/modules/enquiries/store.ts";

const database = process.env.TEST_DATABASE_URL;
const MIGRATIONS = [
  "0001_catalogue.sql", "0002_staff_auth.sql", "0003_staff_mfa.sql", "0004_room_booking.sql",
  "0005_staff_room_confirmation.sql", "0006_room_confirmation_email.sql",
  "0007_pool.sql", "0008_events.sql", "0009_ops_audit_payments.sql", "0010_front_desk.sql",
  "0011_cms_content.sql", "0012_enquiries.sql",
];
const roles = { reception: randomUUID(), accounts: randomUUID() };

test("enquiries are saved, spam is dropped quietly, and only the team can read them", {
  skip: !database && "set TEST_DATABASE_URL to a disposable PostgreSQL database",
}, async () => {
  const schema = `rl_enq_${randomUUID().replaceAll("-", "")}`;
  const control = new pg.Pool({ connectionString: database, max: 1 });
  const db = new pg.Pool({ connectionString: database, options: `-c search_path=${schema}`, max: 3 });
  const users = Object.fromEntries(Object.entries(roles).map(([role, id]) => [role, { id, role, name: role, email: `${role}@example.test` }]));
  const app = buildApp(createCatalogue(db), undefined, undefined, undefined, undefined, undefined, {
    origin: "https://staff.example.test",
    currentUser: async (request) => {
      const key = request.headers["x-test-role"];
      return typeof key === "string" && users[key] ? (users[key] as never) : null;
    },
    store: createEnquiryStore(db),
  });
  try {
    await control.query(`CREATE SCHEMA ${schema}`);
    for (const file of MIGRATIONS) await db.query(await readFile(new URL(`../src/db/migrations/${file}`, import.meta.url), "utf8"));
    for (const [role, id] of Object.entries(roles)) {
      await db.query("INSERT INTO staff_users (id, email, name, role, password_hash) VALUES ($1,$2,$3,$4,'fixture')", [id, `${role}@example.test`, role, role]);
    }

    const ok = await app.inject({
      method: "POST", url: "/api/v1/enquiries",
      payload: { kind: "pool", name: "Asha Rao", email: "Asha@Example.test", phone: "+91 98765 43210", details: { visitDate: "2027-01-10", adults: 2 } },
    });
    assert.equal(ok.statusCode, 201);
    assert.ok(ok.json().id);

    assert.equal((await app.inject({ method: "POST", url: "/api/v1/enquiries", payload: { kind: "contact", name: "X", email: "not-an-email", message: "hi" } })).statusCode, 422);
    assert.equal((await app.inject({ method: "POST", url: "/api/v1/enquiries", payload: { kind: "contact", name: "X", email: "x@example.test", message: "  " } })).statusCode, 422);
    assert.equal((await app.inject({ method: "POST", url: "/api/v1/enquiries", payload: { kind: "other", name: "X", email: "x@example.test" } })).statusCode, 400);

    // Hidden field filled in: accepted quietly, nothing stored
    const bot = await app.inject({ method: "POST", url: "/api/v1/enquiries", payload: { kind: "contact", name: "Bot", email: "bot@example.test", message: "buy", website: "http://spam" } });
    assert.equal(bot.statusCode, 201);
    assert.equal((await db.query("SELECT count(*)::int n FROM enquiries")).rows[0].n, 1);

    // Saved with a normalised email
    assert.equal((await db.query("SELECT email FROM enquiries")).rows[0].email, "asha@example.test");

    // Reading the list: sign-in and team role required
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/admin/enquiries" })).statusCode, 401);
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/admin/enquiries", headers: { "x-test-role": "accounts" } })).statusCode, 403);
    const list = await app.inject({ method: "GET", url: "/api/v1/admin/enquiries", headers: { "x-test-role": "reception" } });
    assert.equal(list.statusCode, 200);
    assert.equal(list.json().data.length, 1);
    assert.equal(list.json().data[0].kind, "pool");

    // Marking handled: origin, sign-in and role checks, then the change itself
    const id = list.json().data[0].id;
    assert.equal((await app.inject({ method: "PATCH", url: `/api/v1/admin/enquiries/${id}`, headers: { "x-test-role": "reception" }, payload: { handled: true } })).statusCode, 403);
    assert.equal((await app.inject({ method: "PATCH", url: `/api/v1/admin/enquiries/${id}`, headers: { "x-test-role": "reception", origin: "https://staff.example.test" }, payload: { handled: true } })).statusCode, 200);
    assert.equal((await app.inject({ method: "PATCH", url: `/api/v1/admin/enquiries/${id}`, headers: { "x-test-role": "accounts", origin: "https://staff.example.test" }, payload: { handled: false } })).statusCode, 403);
    const after = await app.inject({ method: "GET", url: "/api/v1/admin/enquiries", headers: { "x-test-role": "reception" } });
    assert.equal(after.json().data[0].handled, true);
  } finally {
    await app.close();
    await db.end();
    await control.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await control.end();
  }
});
