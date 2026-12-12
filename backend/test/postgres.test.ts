import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import pg from "pg";
import { buildApp } from "../src/app.ts";
import { createRoomInventorySummary, createRoomUnitReader, createStaffStore } from "../src/modules/auth/repository.ts";
import { createStaffAuth, hashPassword } from "../src/modules/auth/service.ts";
import { createStaffMfa, totpCode } from "../src/modules/auth/totp.ts";
import { createCatalogue } from "../src/modules/rooms/catalogue.ts";

const database = process.env.TEST_DATABASE_URL;

test("catalogue, migrations, MFA replay protection and staff dashboard work on PostgreSQL", {
  skip: !database && "set TEST_DATABASE_URL to a disposable PostgreSQL database",
}, async () => {
  const schema = `rl_test_${randomUUID().replaceAll("-", "")}`;
  const control = new pg.Pool({ connectionString: database, max: 1 });
  const db = new pg.Pool({ connectionString: database, options: `-c search_path=${schema}`, max: 3 });
  const origin = "https://staff.example.test";
  const mfa = createStaffMfa(Buffer.alloc(32, 9));
  const app = buildApp(createCatalogue(db), {
    origin,
    secureCookie: true,
    auth: createStaffAuth(createStaffStore(db), mfa),
    listRoomUnits: createRoomUnitReader(db),
    summarizeRoomInventory: createRoomInventorySummary(db),
  });
  try {
    await control.query(`CREATE SCHEMA ${schema}`);
    for (const file of ["0001_catalogue.sql", "0002_staff_auth.sql", "0003_staff_mfa.sql"]) {
      const sql = await readFile(new URL(`../src/db/migrations/${file}`, import.meta.url), "utf8");
      await db.query(sql);
    }

    const email = "owner@example.test";
    const password = "test fixture password only";
    const id = randomUUID();
    const { sealed, uri } = mfa.enroll(id, email);
    const encoded = new URL(uri).searchParams.get("secret")!;
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const seed = Buffer.from(
      encoded.match(/.{8}/g)!.flatMap((chunk) => {
        const bits = BigInt([...chunk].reduce((n, value) => n * 32 + alphabet.indexOf(value), 0));
        return [32n, 24n, 16n, 8n, 0n].map((shift) => Number((bits >> shift) & 255n));
      }),
    );
    await db.query(
      "INSERT INTO staff_users (id, email, name, role, password_hash, mfa_seed) VALUES ($1,$2,$3,$4,$5,$6)",
      [id, email, "Test Owner", "owner", await hashPassword(password), sealed],
    );
    const { rows } = await db.query(`
      INSERT INTO room_types (slug, name, max_adults, max_children, from_price_paise, cover_image_url, is_active)
      VALUES ('fixture-suite', 'Fixture Suite', 2, 1, 450000, 'https://example.test/suite.webp', true)
      RETURNING id
    `);
    await db.query("INSERT INTO room_units (room_type_id, code, status) VALUES ($1,$2,$3)", [rows[0].id, "A101", "maintenance"]);

    const catalogue = await app.inject("/api/v1/rooms");
    assert.equal(catalogue.statusCode, 200);
    assert.equal(catalogue.json().data[0].slug, "fixture-suite");

    const otp = totpCode(seed, Math.floor(Date.now() / 30_000));
    const login = () => app.inject({ method: "POST", url: "/api/v1/auth/login", headers: { origin }, payload: { email, password, otp } });
    const attempts = await Promise.all([login(), login()]);
    assert.deepEqual(attempts.map(({ statusCode }) => statusCode).sort(), [200, 401]);
    const success = attempts.find(({ statusCode }) => statusCode === 200)!;
    const cookie = String(success.headers["set-cookie"]).split(";")[0];
    const dashboard = () => app.inject({ url: "/api/v1/admin/dashboard", headers: { cookie } });
    const summary = await dashboard();
    assert.equal(summary.statusCode, 200);
    assert.deepEqual(summary.json(), { roomInventory: { total: 1, active: 0, maintenance: 1 } });

    await db.query("UPDATE staff_users SET role = 'accounts' WHERE id = $1", [id]);
    assert.deepEqual((await dashboard()).json(), { roomInventory: null });
    const denied = await app.inject({ url: "/api/v1/admin/room-units", headers: { cookie } });
    assert.equal(denied.statusCode, 403);

    const logout = await app.inject({ method: "POST", url: "/api/v1/auth/logout", headers: { cookie, origin } });
    assert.equal(logout.statusCode, 204);
    assert.equal((await dashboard()).statusCode, 401);
  } finally {
    try {
      await app.close();
      await db.end();
      await control.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    } finally {
      await control.end();
    }
  }
});
