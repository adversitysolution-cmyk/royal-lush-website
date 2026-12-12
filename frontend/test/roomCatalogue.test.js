import assert from "node:assert/strict";
import test from "node:test";
import { getRoom, listRooms } from "../src/lib/roomCatalogue.js";

const room = {
  slug: "suite-room",
  name: "Suite Room",
  fromPrice: { amount: 450000, currency: "INR", formatted: "₹4,500" },
  maxAdults: 2,
  maxChildren: 1,
  coverImage: { url: "https://example.test/suite.webp", alt: "Suite room" },
};

test("the catalogue reads the same-origin endpoint without sending session cookies", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => Response.json({ data: [room] }));
  const signal = new AbortController().signal;

  const [card] = await listRooms(signal);

  assert.equal(card.priceLabel, "₹4,500");
  assert.equal(card.cover, room.coverImage.url);
  assert.deepEqual(request.mock.calls[0].arguments, [
    "/api/v1/rooms",
    { credentials: "omit", headers: { Accept: "application/json" }, signal },
  ]);
});

test("room detail keeps adult and child limits separate and uses the cover for an empty gallery", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => Response.json({ ...room, gallery: [] }));

  const detail = await getRoom("suite-room");

  assert.deepEqual(detail.images, [room.coverImage.url]);
  assert.deepEqual(detail.attributes.map(({ label, value }) => [label, value]), [
    ["Adults", 2],
    ["Children", 1],
  ]);
  assert.equal(request.mock.calls[0].arguments[0], "/api/v1/rooms/suite-room");
});

test("a missing detail returns null while a failed request rejects", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 404 }));

  assert.equal(await getRoom("../admin/bookings"), null);
  assert.equal(request.mock.callCount(), 0);
  assert.equal(await getRoom("unknown-room"), null);

  request.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  await assert.rejects(() => listRooms(), /Could not load/);
});

test("catalogue images must be HTTPS URLs without embedded credentials", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () => Response.json({
    data: [{ ...room, coverImage: { url: "http://example.test/room.webp" } }],
  }));
  await assert.rejects(() => listRooms(), /Invalid catalogue image URL/);

  request.mock.mockImplementation(async () => Response.json({
    ...room,
    gallery: [{ url: "https://user:pass@example.test/room.webp" }],
  }));
  await assert.rejects(() => getRoom("suite-room"), /Invalid catalogue image URL/);
});
