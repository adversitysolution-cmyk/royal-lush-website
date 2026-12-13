import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import pg from "pg";
import { buildApp } from "../src/app.ts";
import { createCatalogue } from "../src/modules/rooms/catalogue.ts";
import { createCmsStore } from "../src/modules/cms/store.ts";

const database = process.env.TEST_DATABASE_URL;
const origin = "https://staff.example.test";
const MIGRATIONS = [
  "0001_catalogue.sql", "0002_staff_auth.sql", "0003_staff_mfa.sql", "0004_room_booking.sql",
  "0005_staff_room_confirmation.sql", "0006_room_confirmation_email.sql",
  "0007_pool.sql", "0008_events.sql", "0009_ops_audit_payments.sql", "0010_front_desk.sql", "0011_cms_content.sql",
];
const roles = { owner: randomUUID(), manager: randomUUID(), content_editor: randomUUID(), reception: randomUUID(), accounts: randomUUID() };

test("CMS: public reads, owner edits, manager rates, validation and audit hold on PostgreSQL", {
  skip: !database && "set TEST_DATABASE_URL to a disposable PostgreSQL database",
}, async () => {
  const schema = `rl_cms_${randomUUID().replaceAll("-", "")}`;
  const control = new pg.Pool({ connectionString: database, max: 1 });
  const db = new pg.Pool({ connectionString: database, options: `-c search_path=${schema}`, max: 4 });
  const users = Object.fromEntries(Object.entries(roles).map(([role, id]) => [role, { id, role, name: role, email: `${role}@example.test` }]));
  const app = buildApp(createCatalogue(db), undefined, undefined, undefined, undefined, {
    origin,
    currentUser: async (request) => {
      const key = request.headers["x-test-role"];
      return typeof key === "string" && users[key] ? (users[key] as never) : null;
    },
    store: createCmsStore(db),
  });
  const as = (role: string) => ({ "x-test-role": role, origin });
  const put = (role: string, url: string, payload: unknown) => app.inject({ method: "PUT", url, headers: as(role), payload: payload as never });
  const patch = (role: string, url: string, payload: unknown) => app.inject({ method: "PATCH", url, headers: as(role), payload: payload as never });

  try {
    await control.query(`CREATE SCHEMA ${schema}`);
    for (const file of MIGRATIONS) await db.query(await readFile(new URL(`../src/db/migrations/${file}`, import.meta.url), "utf8"));
    for (const [role, id] of Object.entries(roles)) {
      await db.query("INSERT INTO staff_users (id, email, name, role, password_hash) VALUES ($1,$2,$3,$4,'fixture')", [id, `${role}@example.test`, role, role]);
    }
    const { rows: [suite] } = await db.query<{ id: string }>(`
      INSERT INTO room_types (slug, name, max_adults, max_children, from_price_paise, cover_image_url, is_active)
      VALUES ('suite-room', 'Suite Room', 2, 1, 450000, 'https://example.test/suite.webp', true) RETURNING id`);
    await db.query(`
      INSERT INTO room_types (slug, name, max_adults, max_children, from_price_paise, cover_image_url, is_active)
      VALUES ('hidden-room', 'Hidden', 1, 0, 100, 'https://example.test/h.webp', false)`);
    await db.query("INSERT INTO room_units (room_type_id, code, status) VALUES ($1, 'S101', 'active')", [suite.id]);
    await db.query(`
      INSERT INTO pool_products (slug, kind, name, adult_price_paise, child_price_paise, child_max_age, flat_price_paise, is_active, description)
      VALUES ('daily-swimming', 'day_pass', 'Daily Swimming', 50000, 40000, 10, NULL, true, 'Open pool'),
             ('pool-party', 'party', 'Pool Party', NULL, NULL, NULL, 2500000, false, '')`);
    await db.query(`
      INSERT INTO pool_slots (slug, label, starts_at, ends_at, capacity, sort_order, is_active)
      VALUES ('morning', '9–11 AM', '09:00', '11:00', 25, 1, true), ('night', 'Night', '20:00', '22:00', 25, 2, false)`);
    await db.query(`
      INSERT INTO event_venues (slug, name, capacity, sort_order, is_active) VALUES ('lawn', 'Main Lawn', 800, 1, true), ('terrace', 'Garden Terrace', 250, 2, false)`);
    await db.query(`
      INSERT INTO event_packages (slug, name, price_per_day_paise, min_days, max_days, deposit_percent, inclusions, is_active)
      VALUES ('wedding', 'Wedding Venue Package', 3500000, 1, 3, 25, '{"Decor"}', true)`);

    // Public reads: only active content, no internal fields, cached briefly
    const pool = await app.inject({ method: "GET", url: "/api/v1/pool" });
    assert.equal(pool.statusCode, 200);
    assert.match(String(pool.headers["cache-control"]), /s-maxage=60/);
    const poolBody = pool.json();
    assert.deepEqual(poolBody.passes.map((p: { slug: string }) => p.slug), ["daily-swimming"]);
    assert.equal(poolBody.passes[0].adultPrice.formatted, "₹500");
    assert.equal(poolBody.passes[0].description, "Open pool");
    assert.deepEqual(poolBody.slots.map((s: { slug: string }) => s.slug), ["morning"]);
    assert.equal(poolBody.slots[0].startsAt, "09:00");
    assert.equal("capacity" in poolBody.slots[0], false);

    const banquet = (await app.inject({ method: "GET", url: "/api/v1/banquet" })).json();
    assert.deepEqual(banquet.venues.map((v: { slug: string }) => v.slug), ["lawn"]);
    assert.equal(banquet.packages[0].pricePerDay.formatted, "₹35,000");
    assert.equal(banquet.packages[0].depositPercent, 25);

    assert.equal((await app.inject({ method: "GET", url: "/api/v1/gallery?section=pool" })).json().images.length, 0);
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/gallery?section=nope" })).statusCode, 400);

    // Access
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/admin/cms" })).statusCode, 401);
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/admin/cms", headers: as("reception") })).statusCode, 403);
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/admin/cms", headers: as("accounts") })).statusCode, 403);
    const catalogue = await app.inject({ method: "GET", url: "/api/v1/admin/cms", headers: as("manager") });
    assert.equal(catalogue.statusCode, 200);
    assert.equal(catalogue.json().roomTypes.length, 2);
    assert.equal(catalogue.json().eventVenues.length, 2);

    assert.equal((await patch("manager", "/api/v1/admin/cms/room-types/suite-room", { name: "X" })).statusCode, 403);
    assert.equal((await app.inject({ method: "PATCH", url: "/api/v1/admin/cms/room-types/suite-room", headers: { "x-test-role": "owner" }, payload: { name: "X" } })).statusCode, 403);

    // Owner and content editor change content
    const renamed = await patch("owner", "/api/v1/admin/cms/room-types/suite-room", { name: "Royal Suite", description: "Spacious", isActive: true });
    assert.equal(renamed.statusCode, 200);
    assert.equal((await patch("content_editor", "/api/v1/admin/cms/room-types/suite-room", { tagline: "Calm" })).statusCode, 200);
    assert.equal((await patch("owner", "/api/v1/admin/cms/room-types/suite-room", { id: 5 })).statusCode, 400);
    assert.equal((await patch("owner", "/api/v1/admin/cms/room-types/suite-room", {})).statusCode, 400);
    assert.equal((await patch("owner", "/api/v1/admin/cms/room-types/nope", { name: "X" })).statusCode, 404);
    assert.equal((await app.inject({ method: "PATCH", url: "/api/v1/admin/cms/room-types/suite-room", headers: { "x-test-role": "owner" }, payload: { name: "X" } })).statusCode, 403);
    const publicRoom = await app.inject({ method: "GET", url: "/api/v1/rooms/suite-room" });
    assert.equal(publicRoom.json().name, "Royal Suite");
    assert.equal(publicRoom.json().description, "Spacious");

    // Photos: https only, replaced as a whole list
    assert.equal((await put("owner", "/api/v1/admin/cms/room-types/suite-room/images", { images: [{ url: "http://x.test/a.png", alt: "" }] })).statusCode, 400);
    const photos = await put("owner", "/api/v1/admin/cms/room-types/suite-room/images", { images: [{ url: "https://example.test/1.png", alt: "One" }, { url: "https://example.test/2.png", alt: "Two" }] });
    assert.equal(photos.statusCode, 200);
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/rooms/suite-room" })).json().gallery.length, 2);
    assert.equal((await put("manager", "/api/v1/admin/cms/room-types/suite-room/images", { images: [] })).statusCode, 403);

    // Sale and rates: owner and manager, rates need sale rules first
    assert.equal((await put("content_editor", "/api/v1/admin/cms/room-types/suite-room/sale", { isOpen: true, minNights: 1, maxNights: 5, maxGuests: 3 })).statusCode, 403);
    assert.equal((await put("manager", "/api/v1/admin/cms/room-types/suite-room/sale", { isOpen: true, minNights: 2, maxNights: 1, maxGuests: 3 })).statusCode, 422);
    const sale = await put("manager", "/api/v1/admin/cms/room-types/suite-room/sale", { isOpen: true, minNights: 1, maxNights: 5, maxGuests: 3 });
    assert.equal(sale.statusCode, 200);
    const rates = await put("manager", "/api/v1/admin/cms/room-types/suite-room/rates", {
      rates: [{ date: "2027-01-10", pricePaise: 520000 }, { date: "2027-01-11", pricePaise: 520000 }],
    });
    assert.equal(rates.statusCode, 200);
    assert.equal(rates.json().saved, 2);
    const again = await put("owner", "/api/v1/admin/cms/room-types/suite-room/rates", { rates: [{ date: "2027-01-10", pricePaise: 530000 }] });
    assert.equal(again.statusCode, 200);
    const { rows: [rate] } = await db.query("SELECT price_paise FROM room_nightly_rates WHERE stay_date = '2027-01-10'");
    assert.equal(rate.price_paise, 530000);
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/admin/cms", headers: as("manager") })).json().roomTypes.find((r: { slug: string }) => r.slug === "suite-room").sale.isOpen, true);
    assert.equal((await put("manager", "/api/v1/admin/cms/room-types/hidden-room/rates", { rates: [{ date: "2027-01-10", pricePaise: 1 }] })).statusCode, 409);
    assert.equal((await put("manager", "/api/v1/admin/cms/room-types/suite-room/rates", { rates: [{ date: "2027-13-10", pricePaise: 1 }] })).statusCode, 422);

    // Pool and banquet: owner edits, database rules still apply
    assert.equal((await patch("owner", "/api/v1/admin/cms/pool-products/daily-swimming", { adultPricePaise: 60000, description: "Updated" })).statusCode, 200);
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/pool" })).json().passes[0].adultPrice.formatted, "₹600");
    assert.equal((await patch("owner", "/api/v1/admin/cms/pool-products/daily-swimming", { flatPricePaise: 100 })).statusCode, 422);
    assert.equal((await patch("manager", "/api/v1/admin/cms/pool-products/daily-swimming", { adultPricePaise: 1 })).statusCode, 403);
    assert.equal((await patch("owner", "/api/v1/admin/cms/pool-products/pool-party", { adultPricePaise: 100 })).statusCode, 422);
    assert.equal((await patch("owner", "/api/v1/admin/cms/pool-products/pool-party", { isActive: true })).statusCode, 200);
    assert.equal((await patch("owner", "/api/v1/admin/cms/event-venues/terrace", { isActive: true, capacity: 260 })).statusCode, 200);
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/banquet" })).json().venues.length, 2);
    assert.equal((await patch("owner", "/api/v1/admin/cms/event-packages/wedding", { maxDays: 0 })).statusCode, 400);
    assert.equal((await patch("owner", "/api/v1/admin/cms/event-packages/wedding", { minDays: 4, maxDays: 2 })).statusCode, 422);
    assert.equal((await patch("owner", "/api/v1/admin/cms/event-packages/wedding", { inclusions: ["Decor", "Catering"] })).statusCode, 200);
    assert.deepEqual((await app.inject({ method: "GET", url: "/api/v1/banquet" })).json().packages[0].inclusions, ["Decor", "Catering"]);

    // Gallery
    assert.equal((await put("owner", "/api/v1/admin/cms/gallery/pool", { images: [{ url: "https://example.test/p.png", alt: "Pool" }] })).statusCode, 200);
    assert.equal((await app.inject({ method: "GET", url: "/api/v1/gallery?section=pool" })).json().images[0].alt, "Pool");

    // Every change is recorded
    const { rows } = await db.query("SELECT action FROM staff_audit_log");
    for (const action of ["cms.room_type", "cms.room_images", "cms.room_sale", "cms.room_rates", "cms.pool_product", "cms.event_venue", "cms.event_package", "cms.gallery"]) {
      assert.ok(rows.some((r) => r.action === action), `audit ${action}`);
    }
  } finally {
    await app.close();
    await db.end();
    await control.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    await control.end();
  }
});
