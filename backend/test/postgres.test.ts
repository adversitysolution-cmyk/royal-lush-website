import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import pg from "pg";
import { buildApp } from "../src/app.ts";
import { createRoomInventorySummary, createRoomUnitReader, createStaffStore } from "../src/modules/auth/repository.ts";
import { createStaffAuth, hashPassword } from "../src/modules/auth/service.ts";
import { createStaffMfa, totpCode } from "../src/modules/auth/totp.ts";
import { createRoomCalendar } from "../src/modules/booking/calendar.ts";
import { createRoomBooking } from "../src/modules/booking/repository.ts";
import { createConfirmationOutbox } from "../src/modules/notifications/outbox.ts";
import { deliverPendingConfirmations } from "../src/modules/notifications/roomConfirmation.ts";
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
  const booking = createRoomBooking(db, 15);
  const app = buildApp(createCatalogue(db), {
    origin,
    secureCookie: true,
    auth: createStaffAuth(createStaffStore(db), mfa),
    listRoomUnits: createRoomUnitReader(db),
    summarizeRoomInventory: createRoomInventorySummary(db),
    roomCalendar: createRoomCalendar(db),
    confirmRoomHold: booking.confirmHold,
  }, { store: booking, origin });
  try {
    await control.query(`CREATE SCHEMA ${schema}`);
    for (const file of ["0001_catalogue.sql", "0002_staff_auth.sql", "0003_staff_mfa.sql", "0004_room_booking.sql", "0005_staff_room_confirmation.sql", "0006_room_confirmation_email.sql"]) {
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

    await db.query("UPDATE staff_users SET role = 'owner' WHERE id = $1", [id]);
    await db.query("UPDATE room_units SET status = 'active' WHERE code = 'A101'");
    await db.query("INSERT INTO room_checkout_rules VALUES ($1, 3, 1, 15, true)", [rows[0].id]);
    const { rows: dates } = await db.query<{ check_in: string; check_out: string }>(`
      SELECT (CURRENT_DATE + 4)::text AS check_in, (CURRENT_DATE + 5)::text AS check_out
    `);
    const { check_in: checkIn, check_out: checkOut } = dates[0];
    await db.query("INSERT INTO room_nightly_rates VALUES ($1, $2::date, 450000)", [rows[0].id, checkIn]);

    const params = new URLSearchParams({ checkIn, checkOut, adults: "2" });
    const available = await app.inject(`/api/v1/availability?${params}`);
    assert.equal(available.statusCode, 200);
    assert.equal(available.json().results[0].unitsAvailable, 1);
    const quote = () => app.inject({
      method: "POST", url: "/api/v1/quotes", headers: { origin },
      payload: { domain: "room", checkIn, checkOut, rooms: [{ roomType: "fixture-suite", adults: 2 }] },
    });
    const quotes = await Promise.all([quote(), quote()]);
    assert.deepEqual(quotes.map(({ statusCode }) => statusCode), [200, 200]);
    assert.equal(quotes[0].json().total.amount, 450000);

    const calendarParams = new URLSearchParams({ from: checkIn, to: checkOut });
    const calendar = () => app.inject({ url: `/api/v1/admin/calendar?${calendarParams}`, headers: { cookie } });

    const keys = [randomUUID(), randomUUID()];
    const hold = (index: number) => app.inject({
      method: "POST", url: "/api/v1/bookings", headers: { origin, "idempotency-key": keys[index] },
      payload: { quoteId: quotes[index].json().id, guest: { name: "Test Guest", email: "guest@example.test", phone: "+919000000000" } },
    });
    const holds = await Promise.all([hold(0), hold(1)]);
    assert.deepEqual(holds.map(({ statusCode }) => statusCode).sort(), [201, 409]);
    const winner = holds.findIndex(({ statusCode }) => statusCode === 201);
    const retry = await hold(winner);
    assert.equal(retry.json().reference, holds[winner].json().reference);
    assert.deepEqual((await app.inject(`/api/v1/availability?${params}`)).json().results, []);
    const calendarResult = await calendar();
    assert.equal(calendarResult.statusCode, 200);
    assert.deepEqual(calendarResult.json().rooms[0].entries, [{
      from: checkIn, to: checkOut, kind: "hold", reference: retry.json().reference,
    }]);
    await db.query("UPDATE room_stay_nights SET expires_at = CURRENT_TIMESTAMP - INTERVAL '1 minute'");
    await db.query("UPDATE room_holds SET expires_at = CURRENT_TIMESTAMP - INTERVAL '1 minute'");
    assert.equal((await hold(winner)).json().status, "expired");
    assert.deepEqual((await calendar()).json().rooms[0].entries, []);
    assert.equal((await app.inject(`/api/v1/availability?${params}`)).json().results[0].unitsAvailable, 1);

    const confirm = (reference: string) => app.inject({
      method: "POST", url: `/api/v1/admin/bookings/${reference}/confirm`, headers: { cookie, origin },
    });
    assert.equal((await confirm(retry.json().reference)).statusCode, 403);

    await db.query("UPDATE staff_users SET role = 'manager' WHERE id = $1", [id]);
    assert.equal((await confirm(retry.json().reference)).statusCode, 409);
    const freshQuote = await quote();
    assert.equal(freshQuote.statusCode, 200);
    const freshPayload = { quoteId: freshQuote.json().id, guest: { name: "Test Guest", email: "guest@example.test", phone: "+919000000000" } };
    const freshKey = randomUUID();
    const freshHold = () => app.inject({
      method: "POST", url: "/api/v1/bookings", headers: { origin, "idempotency-key": freshKey }, payload: freshPayload,
    });
    const held = await freshHold();
    assert.equal(held.statusCode, 201);
    const saved = await confirm(held.json().reference);
    assert.equal(saved.statusCode, 200);
    assert.equal(saved.json().status, "confirmed");
    assert.deepEqual((await confirm(held.json().reference)).json(), saved.json());
    const { rows: queuedEmails } = await db.query("SELECT reference, status FROM room_confirmation_emails");
    assert.deepEqual(queuedEmails, [{ reference: held.json().reference, status: "queued" }]);
    const deliveries: string[] = [];
    const outbox = createConfirmationOutbox(db);
    const send = async (job: { recipient: string }) => {
      deliveries.push(job.recipient);
      return { accepted: true as const, providerId: "fixture-provider-id" };
    };
    await Promise.all([deliverPendingConfirmations(outbox, send), deliverPendingConfirmations(outbox, send)]);
    assert.deepEqual(deliveries, ["guest@example.test"]);
    const { rows: sentEmails } = await db.query("SELECT status, provider_id FROM room_confirmation_emails");
    assert.deepEqual(sentEmails, [{ status: "sent", provider_id: "fixture-provider-id" }]);
    const resolved = (await freshHold()).json();
    assert.equal(resolved.status, "confirmed");
    assert.equal(resolved.amountPaid.amount, 0);
    assert.equal(resolved.amountDue.amount, 450000);
    assert.deepEqual((await calendar()).json().rooms[0].entries, [{
      from: checkIn, to: checkOut, kind: "booking", reference: held.json().reference,
    }]);
    assert.deepEqual((await app.inject(`/api/v1/availability?${params}`)).json().results, []);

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
